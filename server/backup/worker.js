// גיבוי מוצפן של אפליקציית הניהול. השרת שומר רק קבצים שהוצפנו בטלפון, ולא שומר את מפתח הפענוח.
import { json, preflight, okOrigin, headers, log, flood, ipOf, login, readBody, b64, rnd, sha } from "../auth.mjs";
const MAX = 24 * 1024 * 1024, KEEP_DAYS = 45, TTL = 90 * 86400;
async function all(env, prefix) { let out = [], cursor; do { const r = await env.BK.list({ prefix, cursor }); out = out.concat(r.keys); cursor = r.list_complete ? undefined : r.cursor; } while (cursor); return out; }
const KEY = /^(s\/\d{4}-\d{2}-\d{2}\/[a-z0-9]{6,20}|i\/idb_[A-Za-z0-9_]{1,60})$/;
const tok = async (t) => "t/" + sha(t);
export default { async fetch(req, env, ctx) {
  if (req.method === "OPTIONS") return preflight(req, "Content-Type, X-Token, X-Info");
  if (req.method !== "POST") return new Response("גיבוי – עזרא הסופר", { headers: headers(req, { "Content-Type": "text/plain; charset=utf-8" }) });
  if (!okOrigin(req)) { log(req, "bad_origin"); return json(req, { error: "הבקשה לא מהאפליקציה" }, 403); }
  if (await flood(req, env.RL_API, "bk:" + ipOf(req))) return json(req, { error: "יותר מדי בקשות. נסה שוב בעוד דקה" }, 429);
  const u = new URL(req.url), old = (req.headers.get("X-Token") || "").slice(0, 100);
  if (u.pathname === "/enroll") {
    const body = await readBody(req); if (!body) return json(req, { error: "בקשה לא תקינה" }, 400);
    const no = await login(req, env, body, ctx); if (no) return no;
    let salt = await env.BK.get("salt"); if (!salt) { salt = b64(rnd(16)); await env.BK.put("salt", salt); }
    if (old) await env.BK.delete(await tok(old)); // כניסה חדשה מבטלת את האסימון הקודם של אותו מכשיר
    const token = b64(rnd(32)); await env.BK.put(await tok(token), String(Date.now()), { expirationTtl: TTL });
    return json(req, { token, salt });
  }
  const seen = old.length < 20 ? null : await env.BK.get(await tok(old));
  if (!seen) { log(req, "bad_token"); return json(req, { error: "צריך להפעיל את הגיבוי מחדש" }, 401); }
  // תוקף מתחדש בשימוש, לכל היותר פעם בשבוע. 90 יום בלי שימוש מבטלים
  if (!(Date.now() - Number(seen) < 7 * 864e5)) await env.BK.put(await tok(old), String(Date.now()), { expirationTtl: TTL });
  if (u.pathname === "/logout") { await env.BK.delete(await tok(old)); return json(req, { ok: true }); }
  if (u.pathname === "/list") { const s = await all(env, "s/"), i = await all(env, "i/"); return json(req, { snaps: s.map((k) => ({ k: k.name, m: k.metadata || {} })), imgs: i.map((k) => k.name.slice(2)) }); }
  const k = u.searchParams.get("k") || ""; if (!KEY.test(k)) return json(req, { error: "בקשה לא תקינה" }, 400);
  if (u.pathname === "/put") {
    if (Number(req.headers.get("Content-Length") || 0) > MAX) return json(req, { error: "הקובץ גדול מדי" }, 413);
    const b = await req.arrayBuffer(); if (b.byteLength < 29 || b.byteLength > MAX) return json(req, { error: "הקובץ גדול מדי" }, 413);
    let info = {}; try { info = JSON.parse(req.headers.get("X-Info") || "{}"); } catch (e) {}
    await env.BK.put(k, b, { metadata: { at: Date.now(), n: Number(info.n) || 0, size: b.byteLength } });
    if (k[0] === "s") { const s = await all(env, "s/"), days = [...new Set(s.map((x) => x.name.split("/")[1]))].sort().reverse().slice(0, KEEP_DAYS); for (const x of s) if (!days.includes(x.name.split("/")[1]) && x.name !== k) await env.BK.delete(x.name); }
    return json(req, { ok: true });
  }
  if (u.pathname === "/get") { const b = await env.BK.get(k, "arrayBuffer"); if (!b) return json(req, { error: "לא נמצא" }, 404); return new Response(b, { headers: headers(req, { "Content-Type": "application/octet-stream" }) }); }
  return json(req, { error: "לא נמצא" }, 404);
} };
