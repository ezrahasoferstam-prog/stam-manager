// אבטחה משותפת לשני השרתים: הרשאת דומיין, הגבלת קצב, אימות קוד, אימות דו-שלבי ולוג.
import { scrypt, timingSafeEqual, createHmac, createHash } from "node:crypto";
export const ORIGINS = ["https://ezrahasoferstam-prog.github.io"];
const enc = new TextEncoder(), dec = new TextDecoder();
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
export const sha = (t) => createHash("sha256").update(t).digest("base64").replace(/[^A-Za-z0-9]/g, "_");
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const okOrigin = (req) => ORIGINS.includes(req.headers.get("Origin") || "");
export function headers(req, extra) {
  const h = {
    "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    "Strict-Transport-Security": "max-age=31536000", "Cache-Control": "no-store", "Vary": "Origin", ...extra };
  if (okOrigin(req)) h["Access-Control-Allow-Origin"] = req.headers.get("Origin");
  return h;
}
export const json = (req, o, status = 200) => new Response(JSON.stringify(o), { status, headers: headers(req, { "Content-Type": "application/json; charset=utf-8" }) });
export const preflight = (req, allow) => new Response(null, { status: okOrigin(req) ? 204 : 403, headers: headers(req, { "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": allow, "Access-Control-Max-Age": "86400" }) });
export const ipOf = (req) => req.headers.get("CF-Connecting-IP") || "x";
// לוג אירועים בלי קודים, בלי מפתחות ובלי אסימונים. כתובת ה-IP מקוצרת
export function log(req, ev, more) {
  const ip = ipOf(req), short = ip.includes(":") ? ip.split(":").slice(0, 3).join(":") + "::" : ip.split(".").slice(0, 3).join(".") + ".x";
  console.log(JSON.stringify({ ev, path: new URL(req.url).pathname, ip: short, country: (req.cf && req.cf.country) || "", ...more }));
}
export async function flood(req, lim, key) { if (!lim) return false; const { success } = await lim.limit({ key }); if (!success) log(req, "rate_limited", { by: "minute" }); return !success; }
const WAIT = 600, MAXBAD = 8;
async function blocked(env, ip) { return Number((await env.AUTH.get("rl:" + ip)) || 0) >= MAXBAD; }
async function bad(env, ip) { const k = "rl:" + ip; await env.AUTH.put(k, String(Number((await env.AUTH.get(k)) || 0) + 1), { expirationTtl: WAIT }); }

/* קוד הכניסה: scrypt עם salt. רשומה ישנה (PBKDF2 עם salt) ממשיכה לעבוד ומשודרגת בכניסה מוצלחת כש-UPGRADE_HASH דלוק */
const N = 16384, R = 8, P = 1;
const sc = (code, salt, o) => new Promise((ok, no) => scrypt(code, salt, 32, { N: o.N, r: o.r, p: o.p, maxmem: 64 << 20 }, (e, k) => (e ? no(e) : ok(b64(k)))));
export async function makeHash(code) { const salt = rnd(16); return { v: "scrypt", N, r: R, p: P, salt: b64(salt), hash: await sc(code, salt, { N, r: R, p: P }), at: new Date().toISOString() }; }
async function check(code, s) {
  if (s.v === "scrypt") return same(await sc(code, unb64(s.salt), s), s.hash);
  const k = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]);
  return same(b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(s.salt), iterations: 100000 }, k, 256)), s.hash);
}

/* אימות דו-שלבי: TOTP לפי RFC 6238 (SHA-1, 6 ספרות, 30 שניות). הסוד נשמר מוצפן ב-AES-GCM עם TOTP_KEY */
const A32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const to32 = (u) => { let b = "", o = ""; for (const x of u) b += x.toString(2).padStart(8, "0"); for (let i = 0; i < b.length; i += 5) o += A32[parseInt(b.slice(i, i + 5).padEnd(5, "0"), 2)]; return o; };
export function totpAt(secret, step) { const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step)); const h = createHmac("sha1", secret).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0"); }
const key = (env) => crypto.subtle.importKey("raw", unb64(env.TOTP_KEY), "AES-GCM", false, ["encrypt", "decrypt"]);
async function seal(env, u) { const iv = rnd(12); return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(env), u)); }
async function open(env, s) { const [a, b] = s.split("."); return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(a) }, await key(env), unb64(b))); }
function step(secret, otp, last) { const now = Math.floor(Date.now() / 30000); for (const d of [0, -1, 1]) if (now + d > last && same(totpAt(secret, now + d), otp)) return now + d; return 0; }
async function second(env, otp) {
  const raw = await env.AUTH.get("totp"); if (!raw) return true;
  const t = JSON.parse(raw), o = String(otp || "").replace(/[\s-]/g, "").toLowerCase();
  if (/^\d{6}$/.test(o)) { const s = step(await open(env, t.s), o, t.last || 0); if (!s) return false; t.last = s; await env.AUTH.put("totp", JSON.stringify(t)); return true; }
  const i = t.rec.indexOf(sha("rec:" + o)); if (i < 0) return false;
  t.rec.splice(i, 1); await env.AUTH.put("totp", JSON.stringify(t)); return true;
}

// מחזיר null כשהכניסה תקינה, או תשובת שגיאה מוכנה
export async function login(req, env, body, ctx) {
  const ip = ipOf(req), code = String(body.code || "").trim().slice(0, 200), raw = await env.AUTH.get("owner");
  if (!raw) return json(req, { error: "עוד לא נקבע קוד בספריית האותיות" }, 409);
  if ((await flood(req, env.RL_LOGIN, "login:" + ip)) || (await blocked(env, ip))) { log(req, "login_blocked"); return json(req, { error: "יותר מדי ניסיונות. נסה שוב בעוד עשר דקות" }, 429); }
  const s = JSON.parse(raw);
  if (!(await check(code, s))) { await bad(env, ip); log(req, "login_failed"); return json(req, { error: "הקוד לא נכון" }, 401); }
  if (await env.AUTH.get("totp")) {
    if (!body.otp) return json(req, { error: "כתוב גם את הקוד מאפליקציית הקודים", otp: true }, 401);
    if (!(await second(env, body.otp))) { await bad(env, ip); log(req, "otp_failed"); return json(req, { error: "הקוד מאפליקציית הקודים לא נכון", otp: true }, 401); }
  }
  log(req, "login_ok");
  if (s.v !== "scrypt" && env.UPGRADE_HASH === "on") ctx.waitUntil(makeHash(code).then((h) => env.AUTH.put("owner", JSON.stringify(h))).catch(() => log(req, "hash_upgrade_failed")));
  return null;
}
export async function totpRoutes(req, env, path, body, ctx) {
  if (!env.TOTP_KEY) return json(req, { error: "אימות דו-שלבי עוד לא הוגדר בשרת" }, 503);
  const no = await login(req, env, path === "/totp/confirm" ? { code: body.code } : body, ctx); if (no) return no;
  if (path === "/totp/begin") {
    if (await env.AUTH.get("totp")) return json(req, { error: "אימות דו-שלבי כבר פעיל" }, 409);
    const u = rnd(20); await env.AUTH.put("totp-new", await seal(env, u), { expirationTtl: 900 });
    const k = to32(u); return json(req, { secret: k, url: "otpauth://totp/" + encodeURIComponent("ניהול סת״ם:עזרא") + "?secret=" + k + "&issuer=" + encodeURIComponent("ניהול סת״ם") });
  }
  if (path === "/totp/confirm") {
    const p = await env.AUTH.get("totp-new"); if (!p) return json(req, { error: "עבר הזמן. התחל שוב" }, 409);
    const s = step(await open(env, p), String(body.otp || "").replace(/\s/g, ""), 0); if (!s) { await bad(env, ipOf(req)); return json(req, { error: "הקוד לא נכון. נסה את הקוד הבא" }, 401); }
    const rec = Array.from({ length: 8 }, () => to32(rnd(10)).toLowerCase());
    await env.AUTH.put("totp", JSON.stringify({ s: p, last: s, rec: rec.map((r) => sha("rec:" + r)) })); await env.AUTH.delete("totp-new");
    log(req, "totp_on"); return json(req, { ok: true, recovery: rec.map((r) => r.match(/.{4}/g).join("-")) });
  }
  if (path === "/totp/off") { await env.AUTH.delete("totp"); log(req, "totp_off"); return json(req, { ok: true }); }
  return json(req, { error: "לא נמצא" }, 404);
}
export async function readBody(req) { if (!/^application\/json/i.test(req.headers.get("Content-Type") || "")) return null; if (Number(req.headers.get("Content-Length") || 0) > 4096) return null; try { const b = await req.json(); return b && typeof b === "object" ? b : null; } catch (e) { return null; } }
