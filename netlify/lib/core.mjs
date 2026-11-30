// Shared helpers for the training functions: storage, sessions, passwords,
// access rules, Stripe calls and time/credit bookkeeping.
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

// ---------- environment ----------
export function env(name, fallback) {
  const v = process.env[name];
  if (v === undefined || v === "") {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing environment variable ${name}`);
  }
  return v;
}

// ---------- responses ----------
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}
export const fail = (message, status = 400) => json({ error: message }, status);

export async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

// ---------- storage ----------
const store = () => getStore({ name: "training", consistency: "strong" });
const userKey = (email) => `user/${encodeURIComponent(email)}`;

export const normEmail = (e) => String(e || "").trim().toLowerCase();

export async function getUser(email) {
  return (await store().get(userKey(normEmail(email)), { type: "json" })) || null;
}
export async function saveUser(user) {
  user.updatedAt = new Date().toISOString();
  await store().setJSON(userKey(user.email), user);
  return user;
}
export async function listUsers() {
  const { blobs } = await store().list({ prefix: "user/" });
  const out = [];
  for (const b of blobs) {
    const u = await store().get(b.key, { type: "json" });
    if (u) out.push(u);
  }
  return out;
}

export async function getToken(code) {
  return (await store().get(`token/${code}`, { type: "json" })) || null;
}
export async function saveToken(t) {
  await store().setJSON(`token/${t.code}`, t);
  return t;
}
export async function listTokens() {
  const { blobs } = await store().list({ prefix: "token/" });
  const out = [];
  for (const b of blobs) out.push(await store().get(b.key, { type: "json" }));
  return out.filter(Boolean);
}

export async function linkCustomer(customerId, email) {
  await store().set(`customer/${customerId}`, normEmail(email));
}
export async function emailForCustomer(customerId) {
  return (await store().get(`customer/${customerId}`)) || null;
}

// ---------- passwords ----------
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
export function checkPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(password, salt, 64);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

// ---------- sessions (signed cookie, no server-side session store) ----------
const COOKIE = "cdc_training";
const SESSION_DAYS = 30;

const b64url = (buf) => Buffer.from(buf).toString("base64url");
const sign = (data) => crypto.createHmac("sha256", env("SESSION_SECRET")).update(data).digest("base64url");

export function sessionCookie(email) {
  const payload = b64url(JSON.stringify({ e: normEmail(email), x: Date.now() + SESSION_DAYS * 864e5 }));
  const value = `${payload}.${sign(payload)}`;
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export function sessionEmail(req) {
  const raw = req.headers.get("cookie") || "";
  const match = raw.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!match) return null;
  const [payload, sig] = match.slice(COOKIE.length + 1).split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return x > Date.now() ? e : null;
  } catch {
    return null;
  }
}

export async function currentUser(req) {
  const email = sessionEmail(req);
  return email ? await getUser(email) : null;
}

// ---------- access rules ----------
// Trainings are currently free: anyone who requests access with their email gets it
// (user.freeAccess) once an admin approves the request, until an admin pauses it. Employee codes and the Stripe
// subscription path are kept so paid access can be switched back on later.
export function hasAccess(user) {
  if (!user) return false;
  if (user.freeAccess && user.freeAccess.approvedAt && !user.freeAccess.revokedAt) return true;
  if (user.employee && !user.employee.revokedAt) return true;
  const s = user.subscription;
  if (!s) return false;
  const live = ["active", "trialing"].includes(s.status);
  const notExpired = !s.currentPeriodEnd || s.currentPeriodEnd * 1000 > Date.now();
  return live && notExpired;
}

export function accessType(user) {
  if (user.freeAccess) return user.freeAccess.revokedAt ? "revoked" : user.freeAccess.approvedAt ? "free" : "pending";
  if (user.employee && !user.employee.revokedAt) return "employee";
  if (user.subscription) return `subscription (${user.subscription.status})`;
  return "none";
}

export function publicUser(user) {
  return {
    email: user.email,
    name: user.name,
    organization: user.organization || "",
    role: user.role || "",
    access: hasAccess(user),
    accessType: accessType(user),
    subscription: user.subscription
      ? {
          status: user.subscription.status,
          currentPeriodEnd: user.subscription.currentPeriodEnd,
          cancelAtPeriodEnd: !!user.subscription.cancelAtPeriodEnd,
        }
      : null,
    inProgress: Object.fromEntries(
      Object.entries(user.inProgress || {}).map(([id, p]) => [id, { seconds: p.seconds, startedAt: p.startedAt }])
    ),
    completions: user.completions || [],
  };
}

export function newUser({ email, name, organization, role, password }) {
  return {
    email: normEmail(email),
    name: String(name || "").trim().slice(0, 120),
    organization: String(organization || "").trim().slice(0, 160),
    role: String(role || "").trim().slice(0, 80),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    employee: null,
    subscription: null,
    stripeCustomerId: null,
    inProgress: {},
    completions: [],
  };
}

// ---------- access codes (single use, issued by the admin to employees) ----------
export function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
  const pick = () => Array.from(crypto.randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  return `CDC-${pick()}-${pick()}`;
}

export async function redeemCode(user, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return "Enter an access code.";
  const t = await getToken(code);
  if (!t) return "That access code was not found.";
  if (t.revokedAt) return "That access code has been cancelled.";
  if (t.redeemedBy && t.redeemedBy !== user.email) return "That access code has already been used.";
  t.redeemedBy = user.email;
  t.redeemedAt = t.redeemedAt || new Date().toISOString();
  await saveToken(t);
  user.employee = { code, note: t.note || "", grantedAt: t.redeemedAt, revokedAt: null };
  return null;
}

// ---------- Stripe (REST API, no SDK) ----------
function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function stripe(method, path, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params && method !== "GET" ? form(params) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Stripe error ${res.status}`);
  return data;
}

export function applySubscription(user, sub) {
  user.subscription = {
    id: sub.id,
    status: sub.status,
    currentPeriodEnd: sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? null,
    cancelAtPeriodEnd: !!sub.cancel_at_period_end,
  };
  return user;
}

// Pull the latest subscription for this customer straight from Stripe.
// Used right after checkout so access does not depend on the webhook arriving first.
export async function refreshFromStripe(user) {
  if (!user.stripeCustomerId || !process.env.STRIPE_SECRET_KEY) return user;
  const list = await stripe("GET", `subscriptions?customer=${user.stripeCustomerId}&status=all&limit=5`);
  const sub = (list.data || []).sort((a, b) => b.created - a.created)[0];
  if (sub) applySubscription(user, sub);
  return user;
}

export function verifyStripeSignature(rawBody, header, secret, toleranceSec = 300) {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i), p.slice(i + 1)];
    })
  );
  const sigs = header
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));
  const t = Number(parts.t);
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  return sigs.some(
    (s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))
  );
}

// ---------- learning time ----------
// The page sends a heartbeat each minute while the learner is active on a lesson.
// Credit for a module = time actually recorded, capped at the module's length.
export const HEARTBEAT_SECONDS = 60;

export function siteUrl(req) {
  // The request's own origin works for production, deploy previews and local dev alike.
  return process.env.SITE_URL_OVERRIDE || new URL(req.url).origin;
}
