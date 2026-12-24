// שומר הספרייה: מחזיר את מפתחות הפענוח רק אחרי קוד כניסה נכון (ואימות דו-שלבי אם הופעל).
import { json, preflight, okOrigin, headers, log, flood, ipOf, login, makeHash, totpRoutes, readBody } from "../auth.mjs";
const keys = (env) => ({ key: env.LIB_KEY, key2: env.LIB_KEY2, key3: env.LIB_KEY3 });
export default { async fetch(req, env, ctx) {
  if (req.method === "OPTIONS") return preflight(req, "Content-Type");
  if (req.method !== "POST") return new Response("ספריית הקורס – עזרא הסופר", { headers: headers(req, { "Content-Type": "text/plain; charset=utf-8" }) });
  if (!okOrigin(req)) { log(req, "bad_origin"); return json(req, { error: "הבקשה לא מהאפליקציה" }, 403); }
  if (await flood(req, env.RL_API, "lib:" + ipOf(req))) return json(req, { error: "יותר מדי בקשות. נסה שוב בעוד דקה" }, 429);
  const body = await readBody(req); if (!body) return json(req, { error: "בקשה לא תקינה" }, 400);
  const path = new URL(req.url).pathname;
  if (path === "/status") return json(req, { ready: !!(await env.AUTH.get("owner")), totp: !!(await env.AUTH.get("totp")) });
  if (path === "/setup") {
    if (await env.AUTH.get("owner")) { log(req, "setup_denied"); return json(req, { error: "כבר נקבע קוד" }, 409); }
    if (await flood(req, env.RL_LOGIN, "setup:" + ipOf(req))) return json(req, { error: "יותר מדי ניסיונות" }, 429);
    const code = String(body.code || "").trim(); if (code.length < 10 || code.length > 200) return json(req, { error: "הקוד צריך להיות לפחות 10 תווים" }, 400);
    await env.AUTH.put("owner", JSON.stringify(await makeHash(code))); log(req, "setup"); return json(req, keys(env));
  }
  if (path === "/unlock") return (await login(req, env, body, ctx)) || json(req, keys(env));
  if (path.startsWith("/totp/")) return totpRoutes(req, env, path, body, ctx);
  return json(req, { error: "לא נמצא" }, 404);
} };
