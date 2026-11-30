// Passwordless access for the training portal.
// POST /api/training/request      {name, email, organization, role, website}  request access (admin must approve)
// POST /api/training/signin-link  {email}                                      email a one-time sign-in link
// POST /api/training/signin       {e, x, t}                                    use a sign-in link
// POST /api/training/logout
import {
  body, fail, json, getUser, saveUser, newUser, sessionCookie, clearCookie, publicUser, normEmail, EMAIL_RE,
  rateLimit, clientIp, checkLinkToken, emailConfigured,
} from "../lib/core.mjs";
import { makeApproveLink, emailSigninLink } from "../lib/emails.mjs";
import { notifyAdmin } from "../lib/core.mjs";

const SAME_ANSWER = "If that email has a training account, we just sent it a sign-in link. Check your inbox (and spam folder).";

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  // Without SESSION_SECRET no one can stay signed in; stop before saving anything.
  if (!process.env.SESSION_SECRET) {
    return fail("Training sign-up isn't available yet. Please try again later or email admin@communitydevelopment.center.", 503);
  }
  const action = new URL(req.url).pathname.split("/").pop();
  const ip = clientIp(req);
  const b = await body(req);

  if (action === "request") {
    if (b.website) return json({ ok: true }); // honeypot field: bots fill it, people never see it
    if (!(await rateLimit(`request|${ip}`, 5, 3600))) return fail("Too many requests. Please try again in an hour.", 429);
    const email = normEmail(b.email);
    const name = String(b.name || "").trim();
    if (!EMAIL_RE.test(email) || email.length > 254) return fail("Enter a valid email address.");
    if (!name) return fail("Enter your full name as it should appear on certificates.");
    if (!String(b.organization || "").trim()) return fail("Enter your organization (or \"Independent\").");
    if (!String(b.role || "").trim()) return fail("Select your role.");

    const existing = await getUser(email);
    if (existing) {
      // Don't reveal account details; point them to the sign-in link instead.
      return fail("This email already has a training request. Use \"Email me a sign-in link\" to get back in.", 409);
    }
    const user = newUser({ email, name, organization: b.organization, role: b.role });
    await saveUser(user);
    const approveLink = await makeApproveLink(req, user);
    await notifyAdmin(req, {
      Name: user.name,
      Email: user.email,
      Organization: user.organization,
      Role: user.role,
      "Approve link": approveLink,
    });
    return json({ user: publicUser(user) }, 201, { "Set-Cookie": sessionCookie(email) });
  }

  if (action === "signin-link") {
    const email = normEmail(b.email);
    if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.");
    if (!emailConfigured()) return fail("Email sign-in isn't set up yet. Please email admin@communitydevelopment.center.", 503);
    const okIp = await rateLimit(`signin-link-ip|${ip}`, 10, 3600);
    const okEmail = await rateLimit(`signin-link-email|${email}`, 3, 900);
    if (!okIp || !okEmail) return fail("Too many sign-in requests. Please wait 15 minutes and try again.", 429);
    const user = await getUser(email);
    if (user && !user.freeAccess?.revokedAt) {
      try {
        await emailSigninLink(req, user);
      } catch (e) {
        console.error("Sign-in email failed:", e.message);
        return fail("We couldn't send the email right now. Please try again later.", 502);
      }
    }
    return json({ ok: true, message: SAME_ANSWER });
  }

  if (action === "signin") {
    if (!(await rateLimit(`signin|${ip}`, 20, 3600))) return fail("Too many attempts. Please try again later.", 429);
    const user = await getUser(b.e);
    if (!user || !user.signin || !checkLinkToken("signin", user.email, user.signin.nonce, b.x, b.t) || String(user.signin.expiresAt) !== String(b.x)) {
      return fail("This sign-in link is invalid, already used, or expired. Request a new one from the Training page.", 400);
    }
    user.signin = null; // one use only
    await saveUser(user);
    return json({ user: publicUser(user) }, 200, { "Set-Cookie": sessionCookie(user.email) });
  }

  if (action === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
  }

  return fail("Not found", 404);
};

export const config = {
  path: ["/api/training/request", "/api/training/signin-link", "/api/training/signin", "/api/training/logout"],
};
