// Approve a training access request from the link in the admin's notification email.
// GET  /api/training/approve?e=&x=&t=   show who is being approved (no change)
// POST /api/training/approve {e, x, t}  approve, then email the learner a sign-in link
// The page asks for a button click, so email scanners that pre-open links can't approve anyone.
import { json, fail, body, getUser, saveUser, checkLinkToken, rateLimit, clientIp, accessType } from "../lib/core.mjs";
import { emailApproved } from "../lib/emails.mjs";

async function load(params) {
  const user = await getUser(params.e);
  if (!user || !user.approve || String(user.approve.expiresAt) !== String(params.x)) return null;
  return checkLinkToken("approve", user.email, user.approve.nonce, params.x, params.t) ? user : null;
}

export default async (req) => {
  if (!process.env.SESSION_SECRET) return fail("Training isn't set up yet.", 503);
  if (!(await rateLimit(`approve|${clientIp(req)}`, 30, 3600))) return fail("Too many attempts. Please try again later.", 429);

  const params = req.method === "GET" ? Object.fromEntries(new URL(req.url).searchParams) : await body(req);
  const user = await load(params);
  if (!user) return fail("This approval link is invalid, already used, or expired. Approve the request from the training admin page instead.", 400);

  const who = { name: user.name, email: user.email, organization: user.organization, role: user.role, requestedAt: user.createdAt, status: accessType(user) };
  if (req.method === "GET") return json({ request: who });
  if (req.method !== "POST") return fail("Method not allowed", 405);

  user.freeAccess = user.freeAccess || { requestedAt: user.createdAt };
  user.freeAccess.approvedAt = user.freeAccess.approvedAt || new Date().toISOString();
  user.freeAccess.revokedAt = null;
  user.approve = null; // one use only
  await saveUser(user);
  const email = await emailApproved(req, user);
  return json({ ok: true, emailed: email === "sent", email, request: { ...who, status: "free" } });
};

export const config = { path: "/api/training/approve" };
