// Plinth Meta Bridge — Cloudflare Worker
// 1) GET  /webhook  : Meta webhook verification
// 2) POST /webhook  : Lead Ads (leadgen) → fetch full lead → Firestore "meta_leads_inbox"
// 3) POST /capi     : CRM sends lead-quality updates → Meta Conversions API (CRM integration)
// 4) GET  /health   : simple status check
//
// Secrets (wrangler secret put ...):
//   META_APP_SECRET, META_VERIFY_TOKEN, META_ACCESS_TOKEN (system-user token),
//   META_DATASET_ID, FIREBASE_PROJECT_ID, GCP_SA_EMAIL, GCP_SA_PRIVATE_KEY
// Vars (wrangler.toml): GRAPH_VERSION, INBOX_COLLECTION, ALLOWED_ORIGIN

const ALLOWED_CAPI_EVENTS = new Set([
  "Lead",            // lead received / first contact
  "QualifiedLead",   // interested / potential
  "Opportunity",     // proposal sent
  "Converted",       // won (approved job)
  "Disqualified",    // dead / not a fit
]);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (request.method === "OPTIONS") return cors(env, new Response(null, { status: 204 }));
      if (url.pathname === "/health") return json({ ok: true, service: "plinth-meta-bridge" });
      if (url.pathname === "/privacy" || url.pathname === "/data-deletion") {
        return new Response(PRIVACY_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      if (url.pathname === "/webhook" && request.method === "GET") return verifyWebhook(url, env);
      if (url.pathname === "/webhook" && request.method === "POST") return handleWebhook(request, env, ctx);
      if (url.pathname === "/capi" && request.method === "POST") return cors(env, await handleCapi(request, env));
      if (url.pathname.startsWith("/admin/")) return handleAdmin(url, request, env);
      return json({ error: "not_found" }, 404);
    } catch (err) {
      console.error("unhandled", err && err.stack ? err.stack : err);
      return json({ error: "internal_error" }, 500);
    }
  },
};

// ---------- Webhook ----------

function verifyWebhook(url, env) {
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && timingSafeEqual(token, env.META_VERIFY_TOKEN)) {
    return new Response(challenge || "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

async function handleWebhook(request, env, ctx) {
  const raw = await request.text();
  const sig = request.headers.get("X-Hub-Signature-256") || "";
  const expected = "sha256=" + (await hmacHex(env.META_APP_SECRET, raw));
  if (!timingSafeEqual(sig, expected)) return new Response("bad signature", { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }

  const jobs = [];
  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field === "leadgen" && change.value && change.value.leadgen_id) {
        jobs.push(processLead(change.value, env));
      }
    }
  }
  // Answer Meta fast; finish work in the background.
  ctx.waitUntil(Promise.allSettled(jobs).then((r) =>
    r.filter((x) => x.status === "rejected").forEach((x) => console.error("lead failed", x.reason))));
  return new Response("EVENT_RECEIVED", { status: 200 });
}

async function processLead(v, env) {
  const fields = "id,created_time,field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,form_id,platform,is_organic";
  const lead = await graph(env, `/${v.leadgen_id}?fields=${fields}`);

  const answers = {};
  for (const f of lead.field_data || []) answers[f.name] = (f.values || []).join(", ");

  const doc = {
    leadgen_id: lead.id,
    created_time: lead.created_time || null,
    received_at: new Date().toISOString(),
    page_id: v.page_id || null,
    form_id: lead.form_id || v.form_id || null,
    ad_id: lead.ad_id || v.ad_id || null,
    ad_name: lead.ad_name || null,
    adset_id: lead.adset_id || null,
    adset_name: lead.adset_name || null,
    campaign_id: lead.campaign_id || null,
    campaign_name: lead.campaign_name || null,
    platform: lead.platform || null,            // fb / ig
    is_organic: !!lead.is_organic,
    full_name: answers.full_name || pick(answers, ["name", "الاسم"]) || null,
    phone: answers.phone_number || pick(answers, ["phone", "رقم_الهاتف"]) || null,
    email: answers.email || null,
    city: answers.city || null,
    answers,                                     // every form question, as-is
    source: "Meta Lead Ads",
    status: "new",                               // CRM flips to "imported" after creating the lead
  };

  await firestoreCreate(env, env.INBOX_COLLECTION || "meta_leads_inbox", lead.id, doc);
}

function pick(obj, keys) {
  for (const k of keys) if (obj[k]) return obj[k];
  return null;
}

// ---------- Admin (guarded by ?key=META_VERIFY_TOKEN) ----------
// GET /admin/status?key=...&page=PAGE_ID     → token check + current page subscriptions
// GET /admin/subscribe?key=...&page=PAGE_ID  → subscribe this app to the page's leadgen events

async function handleAdmin(url, request, env) {
  if (!timingSafeEqual(url.searchParams.get("key") || "", env.META_VERIFY_TOKEN)) return json({ error: "forbidden" }, 403);
  const pageId = url.searchParams.get("page") || "209075176158298";
  const out = { page: pageId };
  try {
    const me = await graph(env, "/me?fields=id,name");
    out.token_owner = me;
    const page = await graph(env, `/${pageId}?fields=name,access_token`);
    out.page_name = page.name;
    if (!page.access_token) throw new Error("no page access_token returned (check system user page assignment)");
    const pageEnv = { ...env, META_ACCESS_TOKEN: page.access_token };
    if (url.pathname === "/admin/subscribe") {
      out.subscribe = await graphPost(pageEnv, `/${pageId}/subscribed_apps?subscribed_fields=leadgen`, {});
    }
    out.subscribed_apps = await graph(pageEnv, `/${pageId}/subscribed_apps`);
    if (url.pathname === "/admin/debug") {
      const appToken = `${env.META_APP_ID || "3028749164138853"}|${env.META_APP_SECRET}`;
      const dbg = async (t) => {
        const r = await fetch(`https://graph.facebook.com/${env.GRAPH_VERSION || "v27.0"}/debug_token?input_token=${encodeURIComponent(t)}&access_token=${encodeURIComponent(appToken)}`);
        const d = (await r.json()).data || {};
        return { type: d.type, app_id: d.app_id, valid: d.is_valid, expires_at: d.expires_at, scopes: d.scopes, granular_scopes: d.granular_scopes, error: d.error };
      };
      out.system_user_token = await dbg(env.META_ACCESS_TOKEN);
      out.page_token = await dbg(page.access_token);
    }
    out.ok = true;
  } catch (e) {
    out.ok = false;
    out.error = String(e && e.message || e);
  }
  return json(out);
}

// ---------- Conversions API (lead quality back to Meta) ----------

async function handleCapi(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const user = await verifyFirebaseIdToken(idToken, env.FIREBASE_PROJECT_ID);
  if (!user) return json({ error: "unauthorized" }, 401);

  let p;
  try { p = await request.json(); } catch { return json({ error: "bad_json" }, 400); }

  const eventName = String(p.event_name || "");
  if (!ALLOWED_CAPI_EVENTS.has(eventName)) return json({ error: "event_not_allowed" }, 400);
  if (!p.leadgen_id && !p.phone && !p.email) return json({ error: "need_leadgen_id_or_contact" }, 400);

  const userData = {};
  if (p.leadgen_id) userData.lead_id = Number(p.leadgen_id);
  if (p.email) userData.em = [await sha256Hex(String(p.email).trim().toLowerCase())];
  if (p.phone) userData.ph = [await sha256Hex(normalizeEgPhone(p.phone))];

  const event = {
    event_name: eventName,
    event_time: Math.floor((p.event_time ? Date.parse(p.event_time) : Date.now()) / 1000),
    action_source: "system_generated",
    user_data: userData,
    custom_data: {
      event_source: "crm",
      lead_event_source: "Plinth CRM",
      ...(p.stage ? { crm_stage: String(p.stage) } : {}),
      ...(p.value ? { value: Number(p.value), currency: String(p.currency || "EGP") } : {}),
    },
  };
  if (p.crm_lead_id && p.event_id_suffix !== false) {
    event.event_id = `${p.crm_lead_id}:${eventName}`; // dedupe: one event per lead per stage
  }

  const res = await graphPost(env, `/${env.META_DATASET_ID}/events`, { data: [event] });
  return json({ ok: true, by: user.uid, meta: res });
}

function normalizeEgPhone(raw) {
  let d = String(raw).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = "20" + d.slice(1); // 01xxxxxxxxx → 201xxxxxxxxx
  return d;
}

// ---------- Meta Graph helpers ----------

async function graph(env, path) {
  const ver = env.GRAPH_VERSION || "v27.0";
  const sep = path.includes("?") ? "&" : "?";
  const proof = await hmacHex(env.META_APP_SECRET, env.META_ACCESS_TOKEN);
  const r = await fetch(`https://graph.facebook.com/${ver}${path}${sep}appsecret_proof=${proof}`, {
    headers: { Authorization: `Bearer ${env.META_ACCESS_TOKEN}` },
  });
  const data = await r.json();
  if (!r.ok) throw new Error("graph GET " + JSON.stringify(data.error || data));
  return data;
}

async function graphPost(env, path, body) {
  const ver = env.GRAPH_VERSION || "v27.0";
  const proof = await hmacHex(env.META_APP_SECRET, env.META_ACCESS_TOKEN);
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(`https://graph.facebook.com/${ver}${path}${sep}appsecret_proof=${proof}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.META_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw new Error("graph POST " + JSON.stringify(data.error || data));
  return data;
}

// ---------- Firestore (service account) ----------

let cachedGoogleToken = null; // { token, exp }

async function googleAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cachedGoogleToken && cachedGoogleToken.exp - 60 > now) return cachedGoogleToken.token;

  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: env.GCP_SA_EMAIL,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const unsigned = b64url(JSON.stringify(header)) + "." + b64url(JSON.stringify(claims));
  const key = await crypto.subtle.importKey(
    "pkcs8", pemToDer(env.GCP_SA_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const jwt = unsigned + "." + b64urlBytes(new Uint8Array(sig));

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt,
  });
  const data = await r.json();
  if (!r.ok) throw new Error("google token " + JSON.stringify(data));
  cachedGoogleToken = { token: data.access_token, exp: now + (data.expires_in || 3600) };
  return cachedGoogleToken.token;
}

async function firestoreCreate(env, collection, docId, obj) {
  const token = await googleAccessToken(env);
  const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const r = await fetch(`${base}/${collection}?documentId=${encodeURIComponent(docId)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFields(obj) }),
  });
  if (r.status === 409) return; // already stored (Meta retries) — fine
  if (!r.ok) throw new Error("firestore " + r.status + " " + (await r.text()));
}

function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  if (typeof v === "object") return { mapValue: { fields: toFields(v) } };
  return { stringValue: String(v) };
}
function toFields(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = toValue(v);
  return out;
}

// ---------- Firebase ID token verification (CRM user) ----------

let jwksCache = null; // { keys, exp }

async function verifyFirebaseIdToken(token, projectId) {
  if (!token || token.split(".").length !== 3) return null;
  const [h, p, s] = token.split(".");
  let header, payload;
  try { header = JSON.parse(b64urlDecodeStr(h)); payload = JSON.parse(b64urlDecodeStr(p)); } catch { return null; }
  if (header.alg !== "RS256" || !header.kid) return null;

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (!payload.sub || payload.exp < now || payload.iat > now + 300) return null;

  if (!jwksCache || jwksCache.exp < now) {
    const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    const data = await r.json();
    jwksCache = { keys: data.keys || [], exp: now + 3600 };
  }
  const jwk = jwksCache.keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;

  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlDecodeBytes(s),
    new TextEncoder().encode(h + "." + p));
  return ok ? { uid: payload.sub, email: payload.email || null } : null;
}

// ---------- small utils ----------

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
}
function cors(env, res) {
  const h = new Headers(res.headers);
  h.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN || "https://plinthcrm.github.io");
  h.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  h.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  return new Response(res.body, { status: res.status, headers: h });
}
async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return hex(new Uint8Array(sig));
}
async function sha256Hex(s) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
}
function hex(bytes) { return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function timingSafeEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function b64url(str) { return b64urlBytes(new TextEncoder().encode(str)); }
function b64urlBytes(bytes) {
  let bin = ""; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecodeBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlDecodeStr(s) { return new TextDecoder().decode(b64urlDecodeBytes(s)); }
function pemToDer(pem) {
  // Accepts: the bare PEM, the PEM with literal "\n", the quoted JSON value, or the whole service-account JSON file.
  let s = String(pem).trim();
  if (s.startsWith("{")) { try { s = JSON.parse(s).private_key || s; } catch { /* fall through */ } }
  s = s.replace(/^["']+|["',]+$/g, "").replace(/\\n/g, "\n");
  const b64 = s.replace(/-----[^-]+-----/g, "").replace(/[^A-Za-z0-9+/=]/g, "");
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

// ---------- Privacy policy page (used as the Meta app's Privacy Policy and Data Deletion URL) ----------
const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy Policy | Plinth &amp; Partners</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.7;color:#222}
h1{font-size:26px;margin-bottom:4px}h2{font-size:18px;margin-top:28px}.muted{color:#666;font-size:14px}
.ar{direction:rtl;text-align:right;border-top:1px solid #ddd;margin-top:48px;padding-top:24px}
</style></head><body>
<h1>Privacy Policy</h1>
<p class="muted">Plinth and Partners decor (Plinth &amp; Partners) — Last updated: 2 December 2026</p>
<p>This policy explains how Plinth &amp; Partners collects and uses personal information submitted through our Facebook and Instagram lead forms and our related systems.</p>
<h2>Information we collect</h2>
<p>When you submit one of our lead forms, we receive the details you enter, such as your name, phone number, email address, city, and your answers to the form's questions (for example, property type or project needs). We also receive the name of the ad or campaign through which you contacted us.</p>
<h2>How we use it</h2>
<p>We use this information only to contact you about your enquiry, prepare proposals, provide our interior design, fit-out, furniture and landscape services, and improve our marketing. We may share the status of an enquiry (for example, whether it became a project) with Meta in hashed or identifier form to measure and improve our advertising.</p>
<h2>Sharing</h2>
<p>We do not sell your personal information. It is accessible only to authorised Plinth &amp; Partners staff and to service providers that host our systems (such as Google Firebase and Cloudflare), who process it on our behalf.</p>
<h2>Retention</h2>
<p>We keep enquiry information for as long as needed to serve you and meet legal and accounting obligations, then delete it.</p>
<h2>Your rights and data deletion</h2>
<p>You can ask us to access, correct or delete your information at any time by emailing <a href="mailto:hello@plinthandpartners.com">hello@plinthandpartners.com</a> or calling 01033339000. Deletion requests are completed within 30 days.</p>
<h2>Contact</h2>
<p>Plinth &amp; Partners, Villa 227, 2nd District, 5th Settlement, New Cairo, Egypt — hello@plinthandpartners.com — 01033339000</p>
<div class="ar" lang="ar">
<h1>سياسة الخصوصية</h1>
<p class="muted">بلنث اند بارتنرز ديكور — آخر تحديث: ٢ ديسمبر ٢٠٢٦</p>
<p>توضّح هذه السياسة كيف نجمع ونستخدم البيانات الشخصية التي تصلنا عبر نماذج طلب التواصل على فيسبوك وإنستجرام وأنظمتنا المرتبطة بها.</p>
<h2>البيانات التي نجمعها</h2>
<p>عند تعبئة أحد نماذجنا نستلم البيانات التي تدخلها، مثل الاسم ورقم الهاتف والبريد الإلكتروني والمدينة وإجاباتك عن أسئلة النموذج، مثل نوع الوحدة أو احتياجات المشروع. ونستلم كذلك اسم الإعلان أو الحملة التي تواصلت معنا من خلالها.</p>
<h2>كيف نستخدمها</h2>
<p>نستخدم هذه البيانات فقط للتواصل معك بخصوص طلبك، وإعداد العروض، وتقديم خدمات التصميم الداخلي والتنفيذ والأثاث واللاندسكيب، وتحسين حملاتنا التسويقية. وقد نُرسل إلى ميتا حالة الطلب، مثل تحوّله إلى مشروع، في صورة مُشفّرة أو بمعرّف، لقياس أداء إعلاناتنا وتحسينه.</p>
<h2>المشاركة</h2>
<p>لا نبيع بياناتك الشخصية. يطّلع عليها فقط موظفو الشركة المخوّلون، ومزودو الخدمات الذين يستضيفون أنظمتنا، مثل جوجل فايربيس وكلاود فلير، ويعالجونها نيابةً عنا.</p>
<h2>مدة الاحتفاظ</h2>
<p>نحتفظ ببيانات الطلب طوال المدة اللازمة لخدمتك والوفاء بالالتزامات القانونية والمحاسبية، ثم نحذفها.</p>
<h2>حقوقك وحذف البيانات</h2>
<p>يمكنك في أي وقت طلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر البريد <a href="mailto:hello@plinthandpartners.com">hello@plinthandpartners.com</a> أو الاتصال على 01033339000. ننفّذ طلبات الحذف خلال ٣٠ يومًا.</p>
<h2>التواصل</h2>
<p>بلنث اند بارتنرز، فيلا ٢٢٧، الحي الثاني، التجمع الخامس، القاهرة الجديدة، مصر — hello@plinthandpartners.com — 01033339000</p>
</div>
</body></html>`;