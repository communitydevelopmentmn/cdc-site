// Shared helpers for the training functions: storage, sessions, signed links,
// rate limits, email, access rules and time/credit bookkeeping.
//
// Sign-in is passwordless: learners request access with their email; an admin approves
// from a link in the notification email; learners sign back in with a one-time link
// emailed to them (Resend). No passwords are stored.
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
  // Only accept JSON bodies; a cross-site HTML form can't send application/json.
  if (!(req.headers.get("content-type") || "").includes("application/json")) return {};
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------- storage ----------
const store = () => getStore({ name: "training", consistency: "strong" });
const userKey = (email) => `user/${encodeURIComponent(email)}`;

export const normEmail = (e) => String(e || "").trim().toLowerCase();
export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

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

// ---------- rate limiting (fixed window, stored in Blobs) ----------
// Returns true when the action is allowed; false once `limit` hits within `windowSec`.
export async function rateLimit(key, limit, windowSec) {
  const k = `rate/${crypto.createHash("sha256").update(key).digest("hex")}`;
  const now = Date.now();
  const rec = (await store().get(k, { type: "json" })) || { start: now, count: 0 };
  if (now - rec.start > windowSec * 1000) { rec.start = now; rec.count = 0; }
  rec.count += 1;
  await store().setJSON(k, rec);
  return rec.count <= limit;
}
// Peek without counting: true when `key` has already used up its limit in this window.
export async function rateBlocked(key, limit, windowSec) {
  const k = `rate/${crypto.createHash("sha256").update(key).digest("hex")}`;
  const rec = await store().get(k, { type: "json" });
  return !!rec && Date.now() - rec.start <= windowSec * 1000 && rec.count >= limit;
}
export function clientIp(req) {
  return req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

// ---------- sessions (signed cookie, no server-side session store) ----------
const COOKIE = "cdc_training";
const SESSION_DAYS = 30;

const b64url = (buf) => Buffer.from(buf).toString("base64url");
const hmac = (data) => crypto.createHmac("sha256", env("SESSION_SECRET")).update(data).digest("base64url");
const safeEqual = (a, b) => typeof a === "string" && typeof b === "string" && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function sessionCookie(email) {
  const payload = b64url(JSON.stringify({ e: normEmail(email), x: Date.now() + SESSION_DAYS * 864e5 }));
  const value = `${payload}.${hmac(`session|${payload}`)}`;
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export function sessionEmail(req) {
  const raw = req.headers.get("cookie") || "";
  const match = raw.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!match) return null;
  const [payload, sig] = match.slice(COOKIE.length + 1).split(".");
  if (!payload || !safeEqual(sig, hmac(`session|${payload}`))) return null;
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

// ---------- signed one-time links ----------
// purpose: "approve" (admin approval link) or "signin" (learner sign-in link).
// `nonce` is stored on the user and changed after use, so each link works once.
export function linkToken(purpose, email, nonce, expiresAt) {
  return hmac(`${purpose}|${normEmail(email)}|${nonce}|${expiresAt}`);
}
export function checkLinkToken(purpose, email, nonce, expiresAt, token) {
  if (!nonce || !expiresAt || Number(expiresAt) < Date.now()) return false;
  return safeEqual(token, linkToken(purpose, email, nonce, expiresAt));
}
export const newNonce = () => crypto.randomBytes(16).toString("base64url");

// ---------- links back to the site ----------
// Only build links for our own hosts, so a forged Host header can't redirect emailed links.
export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const origin = new URL(req.url).origin;
  const host = new URL(origin).hostname;
  const ok = host === "localhost" || host === "127.0.0.1" || host.endsWith("communitydevelopment.center") || host.endsWith(".netlify.app");
  return ok ? origin : "https://communitydevelopment.center";
}

// ---------- email ----------
// Learner emails (sign-in links, approval notices) go through Resend.
// Local testing (`netlify dev`) prints emails to the terminal instead of sending them.
const localDev = () => process.env.NETLIFY_DEV === "true" && !process.env.RESEND_API_KEY;
export const emailConfigured = () => localDev() || !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export async function sendEmail({ to, subject, html, text }) {
  if (localDev()) {
    console.log(`\n[local email] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  if (!emailConfigured()) throw new Error("Email is not configured (RESEND_API_KEY / EMAIL_FROM).");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
  });
  if (!res.ok) throw new Error(`Email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

// Admin notifications go through the site's Netlify form "training-access-request",
// whose email notification the admin set up in Netlify. Posting it from the server
// keeps the approve link out of the requester's hands.
export async function notifyAdmin(req, fields) {
  if (process.env.NETLIFY_DEV === "true") console.log("\n[local admin notification]", JSON.stringify(fields), "\n");
  const params = new URLSearchParams({ "form-name": "training-access-request", ...fields });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${siteUrl(req)}/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: ctrl.signal,
    });
    if (!res.ok) console.error("Admin notification form returned", res.status);
  } catch (e) {
    console.error("Admin notification failed:", e.message);
  } finally {
    clearTimeout(timer);
  }
}

// ---------- access rules ----------
// Trainings are free. A request waits as "pending" until an admin approves it,
// and an admin can pause access at any time.
export function hasAccess(user) {
  return !!(user && user.freeAccess && user.freeAccess.approvedAt && !user.freeAccess.revokedAt);
}

export function accessType(user) {
  if (!user.freeAccess) return "none";
  return user.freeAccess.revokedAt ? "revoked" : user.freeAccess.approvedAt ? "free" : "pending";
}

export function publicUser(user) {
  return {
    email: user.email,
    name: user.name,
    organization: user.organization || "",
    role: user.role || "",
    access: hasAccess(user),
    accessType: accessType(user),
    inProgress: Object.fromEntries(
      Object.entries(user.inProgress || {}).map(([id, p]) => [id, { seconds: p.seconds, startedAt: p.startedAt }])
    ),
    completions: user.completions || [],
  };
}

export function newUser({ email, name, organization, role }) {
  return {
    email: normEmail(email),
    name: String(name || "").trim().slice(0, 120),
    organization: String(organization || "").trim().slice(0, 160),
    role: String(role || "").trim().slice(0, 80),
    createdAt: new Date().toISOString(),
    freeAccess: { requestedAt: new Date().toISOString(), approvedAt: null, revokedAt: null },
    inProgress: {},
    completions: [],
  };
}

// ---------- learning time ----------
// The page sends a heartbeat each minute while the learner is active on a lesson.
// Credit for a module = time actually recorded, capped at the module's length.
export const HEARTBEAT_SECONDS = 60;
