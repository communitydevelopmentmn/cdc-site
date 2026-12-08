// POST /api/training/admin  (header X-Admin-Password)
// actions: listLearners, approveAccess {email}, revokeAccess {email}, restoreAccess {email},
//          sendSigninLink {email}
// Wrong passwords are limited to 10 per IP per 15 minutes; after that the IP is locked out.
import crypto from "node:crypto";
import {
  json, fail, body, env, listUsers, getUser, saveUser, hasAccess, accessType, rateLimit, rateBlocked,
  clientIp, emailConfigured,
} from "../lib/core.mjs";
import { emailApproved, emailSigninLink } from "../lib/emails.mjs";

const LOCK_LIMIT = 10, LOCK_WINDOW = 900;

function passwordOk(req) {
  const given = crypto.createHash("sha256").update(req.headers.get("x-admin-password") || "").digest();
  const real = crypto.createHash("sha256").update(env("ADMIN_PASSWORD")).digest();
  return crypto.timingSafeEqual(given, real);
}

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 10) {
    return fail("Set an ADMIN_PASSWORD of at least 10 characters in Netlify first.", 503);
  }
  const ip = clientIp(req);
  if (await rateBlocked(`adminfail|${ip}`, LOCK_LIMIT, LOCK_WINDOW)) {
    return fail("Too many wrong passwords. Try again in 15 minutes.", 429);
  }
  if (!passwordOk(req)) {
    await rateLimit(`adminfail|${ip}`, LOCK_LIMIT, LOCK_WINDOW);
    return fail("Wrong admin password.", 401);
  }
  const b = await body(req);

  switch (b.action) {
    case "listLearners": {
      const users = await listUsers();
      return json({
        emailConfigured: emailConfigured(),
        learners: users.map((u) => ({
          email: u.email,
          name: u.name,
          organization: u.organization,
          role: u.role || "",
          createdAt: u.createdAt,
          access: hasAccess(u),
          type: accessType(u),
          completions: u.completions || [],
        })),
      });
    }
    case "approveAccess":
    case "revokeAccess":
    case "restoreAccess": {
      const u = await getUser(b.email);
      if (!u) return fail("Learner not found.", 404);
      u.freeAccess = u.freeAccess || { requestedAt: u.createdAt, approvedAt: null, revokedAt: null };
      // Tell the learner on first approval, and when paused access is restored.
      const wasPaused = !!u.freeAccess.revokedAt;
      const notify = b.action !== "revokeAccess" && (!u.freeAccess.approvedAt || wasPaused);
      if (b.action === "revokeAccess") {
        u.freeAccess.revokedAt = new Date().toISOString();
      } else {
        u.freeAccess.revokedAt = null;
        u.freeAccess.approvedAt = u.freeAccess.approvedAt || new Date().toISOString();
        u.approve = null; // the emailed approve link is no longer needed
      }
      await saveUser(u);
      const email = notify ? await emailApproved(req, u, wasPaused && b.action === "restoreAccess") : "none";
      return json({ ok: true, emailed: email === "sent", email });
    }
    case "sendSigninLink": {
      const u = await getUser(b.email);
      if (!u) return fail("Learner not found.", 404);
      if (!emailConfigured()) return fail("Email isn't set up yet (RESEND_API_KEY and EMAIL_FROM).", 503);
      try {
        await emailSigninLink(req, u);
      } catch (e) {
        return fail("The email could not be sent: " + e.message, 502);
      }
      return json({ ok: true });
    }
    default:
      return fail("Unknown action.");
  }
};

export const config = { path: "/api/training/admin" };
