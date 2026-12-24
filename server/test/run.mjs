// בדיקות שרת מקומיות עם KV מדומה: node server/test/run.mjs  (לא נוגע בשרת האמיתי)
import http from "node:http";import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import lib from "../library/worker.js";import bk from "../backup/worker.js";import { totpAt } from "../auth.mjs";
const KV = () => { const m = new Map(); return { m, get: async (k) => { const v = m.get(k); return v && (!v.x || v.x > Date.now()) ? v.v : null; }, put: async (k, v, o = {}) => { m.set(k, { v, md: o.metadata, ttl: o.expirationTtl, x: o.expirationTtl ? Date.now() + o.expirationTtl * 1000 : 0 }); }, delete: async (k) => { m.delete(k); }, list: async ({ prefix }) => ({ keys: [...m].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.md })), list_complete: true }) }; };
export const lim = (n) => { const c = {}; return { limit: async ({ key }) => ({ success: (c[key] = (c[key] || 0) + 1) <= n }) }; };
const f = () => randomBytes(32).toString("base64");
export function mkEnv(o = {}) { const AUTH = KV(), BK = KV(), salt = randomBytes(16); AUTH.m.set("owner", { v: JSON.stringify({ salt: salt.toString("base64"), hash: pbkdf2Sync("test-code-1", salt, 100000, 32, "sha256").toString("base64") }) }); return { AUTH, BK, LIB_KEY: f(), LIB_KEY2: f(), LIB_KEY3: f(), TOTP_KEY: f(), UPGRADE_HASH: "on", RL_LOGIN: lim(1e9), RL_API: lim(1e9), ...o }; }
export const O = "https://ezrahasoferstam-prog.github.io"; const wait = []; export const ctx = { waitUntil: (p) => wait.push(p) }; export const settle = () => Promise.all(wait);
export async function call(w, env, path, body, h = {}, method = "POST") { const r = await w.fetch(new Request("https://x" + path, { method, headers: { Origin: O, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.77", ...h }, body: method === "POST" ? (body instanceof Uint8Array ? body : JSON.stringify(body || {})) : undefined }), env, ctx); let j = null; try { j = await r.clone().json(); } catch (e) {} return { s: r.status, j, r }; }
if (process.argv[2] !== "serve" && process.argv[1].endsWith("run.mjs")) {
  const logs = []; const real = console.log; console.log = (x) => logs.push(String(x)); let bad = 0; const t = (n, ok) => { real((ok ? "✓ " : "✗ ") + n); if (!ok) bad++; };
  const C = { code: "test-code-1" }; let e = mkEnv(), r;
  r = await call(lib, e, "/unlock", { code: "wrong" }); t("קוד שגוי: 401 בלי מפתחות", r.s === 401 && !r.j.key);
  r = await call(lib, e, "/unlock", C); t("קוד ישן (PBKDF2) עדיין נכנס", r.s === 200 && r.j.key === e.LIB_KEY); await settle();
  t("הרשומה שודרגה ל-scrypt", JSON.parse(e.AUTH.m.get("owner").v).v === "scrypt"); r = await call(lib, e, "/unlock", C); t("כניסה אחרי שדרוג", r.s === 200);
  r = await call(lib, e, "/unlock", C, { Origin: "https://evil.example" }); t("דומיין זר: 403, בלי כותרת הרשאה", r.s === 403 && !r.r.headers.get("Access-Control-Allow-Origin"));
  r = await call(lib, e, "/unlock", C, { Origin: "" }); t("בלי דומיין: 403", r.s === 403);
  r = await call(lib, e, "/unlock", C, { "Content-Type": "text/plain" }); t("טופס חוצה-אתרים (text/plain): נדחה", r.s === 400);
  r = await call(lib, e, "/unlock", null, { Origin: "https://evil.example" }, "OPTIONS"); t("preflight מדומיין זר: 403", r.s === 403);
  for (const w of [lib, bk]) { r = await call(w, e, "/x", null, {}, "GET"); t("כותרות אבטחה", ["Content-Security-Policy", "Strict-Transport-Security", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"].every((h) => r.r.headers.get(h))); }
  t("אין כוכבית ב-CORS", (await call(lib, e, "/status")).r.headers.get("Access-Control-Allow-Origin") === O);
  r = await call(lib, e, "/setup", { code: "another-long-code" }); t("אי אפשר לקבוע קוד מחדש", r.s === 409);
  { const x = mkEnv(); let c = []; for (let i = 0; i < 10; i++) c.push((await call(lib, x, "/unlock", { code: "no" + i })).s); t("8 כישלונות ואז 429: " + c.join(), c.slice(0, 8).every((v) => v === 401) && c[8] === 429); t("גם קוד נכון חסום בזמן חסימה", (await call(lib, x, "/unlock", C)).s === 429); t("אותה חסימה תקפה בשרת הגיבוי", (await call(bk, x, "/enroll", C)).s === 429); }
  { const x = mkEnv({ RL_LOGIN: lim(5) }); const c = await Promise.all(Array.from({ length: 12 }, () => call(lib, x, "/unlock", { code: "z" }))); t("12 ניסיונות במקביל: רק 5 נבדקו", c.filter((v) => v.s === 401).length === 5); }
  for (const p of ["/list", "/put?k=s/2026-01-01/abcdef", "/get?k=s/2026-01-01/abcdef", "/logout"]) t("בלי אסימון " + p.split("?")[0] + ": 401", (await call(bk, e, p)).s === 401);
  r = await call(bk, e, "/enroll", C); const T = r.j.token; t("אסימון אקראי של 32 בתים", Buffer.from(T, "base64").length === 32); t("האסימון נשמר רק כ-hash, עם תפוגה", ![...e.BK.m.keys()].some((k) => k.includes(T)) && [...e.BK.m].find(([k]) => k.startsWith("t/"))[1].ttl === 7776000);
  const H = { "X-Token": T }; t("העלאה", (await call(bk, e, "/put?k=s/2026-01-01/abcdef", new Uint8Array(40), H)).s === 200);
  for (const k of ["t/x", "salt", "../owner", "s/2026-01-01/ABC", "i/idb_../x"]) t("מפתח אסור נדחה: " + k, (await call(bk, e, "/get?k=" + encodeURIComponent(k), null, H)).s === 400);
  r = await call(bk, e, "/enroll", C, H); t("כניסה חדשה מבטלת אסימון קודם", (await call(bk, e, "/list", null, H)).s === 401 && (await call(bk, e, "/list", null, { "X-Token": r.j.token })).s === 200);
  { const H2 = { "X-Token": r.j.token }; await call(bk, e, "/logout", null, H2); t("יציאה מבטלת אסימון", (await call(bk, e, "/list", null, H2)).s === 401); }
  // RFC 6238 test vectors (last 6 digits)
  t("TOTP מול וקטורי הבדיקה של RFC 6238", [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]].every(([s, v]) => totpAt(Buffer.from("12345678901234567890"), Math.floor(s / 30)) === v));
  r = await call(lib, e, "/totp/begin", { code: "bad" }); t("הפעלת אימות דו-שלבי דורשת קוד", r.s === 401);
  r = await call(lib, e, "/totp/begin", C); const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const c of r.j.secret) bits += a.indexOf(c).toString(2).padStart(5, "0"); const sec = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2))), now = () => Math.floor(Date.now() / 30000);
  t("הסוד שמור מוצפן", !JSON.stringify([...e.AUTH.m]).includes(r.j.secret)); const c0 = totpAt(sec, now()); r = await call(lib, e, "/totp/confirm", { ...C, otp: c0 }); const rec = r.j.recovery; t("הופעל, 8 קודי חירום", r.s === 200 && rec.length === 8);
  r = await call(lib, e, "/unlock", C); t("קוד בלבד כבר לא מספיק", r.s === 401 && r.j.otp && !r.j.key); t("גם בגיבוי", (await call(bk, e, "/enroll", C)).s === 401);
  t("אותו קוד פעמיים נדחה", (await call(lib, e, "/unlock", { ...C, otp: c0 })).s === 401); t("הקוד הבא עובד", (await call(lib, e, "/unlock", { ...C, otp: totpAt(sec, now() + 1) })).s === 200);
  t("קוד חירום עובד פעם אחת", (await call(lib, e, "/unlock", { ...C, otp: rec[0] })).s === 200 && (await call(lib, e, "/unlock", { ...C, otp: rec[0] })).s === 401);
  t("כיבוי בלי קוד שני נדחה", (await call(lib, e, "/totp/off", C)).s === 401);
  const all = logs.join("\n"); t("הלוג מתעד כישלון, חסימה, דומיין זר ואסימון פסול", ["login_failed", "login_blocked", "bad_origin", "bad_token", "otp_failed"].every((x) => all.includes(x))); t("אין בלוג קודים, מפתחות, אסימונים או IP מלא", ![C.code, "wrong", T, e.LIB_KEY, e.LIB_KEY2, e.LIB_KEY3, e.TOTP_KEY, c0, rec[0], "203.0.113.77"].some((x) => all.includes(x)));
  real(bad ? "\nנכשלו: " + bad : "\nהכול עבר"); process.exit(bad ? 1 : 0);
}
if (process.argv[2] === "serve") { const env = mkEnv(); globalThis.env = env; http.createServer(async (q, s) => { const c = []; for await (const x of q) c.push(x); const h = { ...q.headers, origin: O }; const w = q.headers["x-w"] === "lib" ? lib : bk; const r = await w.fetch(new Request("https://x" + q.url, { method: q.method, headers: h, body: q.method === "POST" ? Buffer.concat(c) : undefined }), env, ctx); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer())); }).listen(8799); }
