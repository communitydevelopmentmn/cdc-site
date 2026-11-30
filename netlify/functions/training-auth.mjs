// POST /api/training/signup  {name, email, password, organization, accessCode?}
// POST /api/training/login   {email, password}
// POST /api/training/logout
// POST /api/training/redeem  {accessCode}   (signed-in learner adds an employee code later)
import {
  body, fail, json, getUser, saveUser, newUser, checkPassword, sessionCookie, clearCookie,
  currentUser, publicUser, redeemCode, normEmail,
} from "../lib/core.mjs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  // Without SESSION_SECRET no one can stay signed in; stop before saving anything.
  if (!process.env.SESSION_SECRET) {
    return fail("Training sign-up isn't available yet. Please try again later or email admin@communitydevelopment.center.", 503);
  }
  const action = new URL(req.url).pathname.split("/").pop();
  const b = await body(req);

  if (action === "signup") {
    const email = normEmail(b.email);
    if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.");
    if (!String(b.name || "").trim()) return fail("Enter your full name as it should appear on certificates.");
    if (String(b.password || "").length < 8) return fail("Password must be at least 8 characters.");
    if (!String(b.organization || "").trim()) return fail("Enter your organization (or \"Independent\").");
    if (!String(b.role || "").trim()) return fail("Select your role.");
    if (await getUser(email)) return fail("An account with that email already exists. Log in instead.", 409);
    const user = newUser({ email, name: b.name, organization: b.organization, role: b.role, password: b.password });
    // A request waits for an admin to approve it on training-admin.html.
    user.freeAccess = { requestedAt: new Date().toISOString(), approvedAt: null, revokedAt: null };
    if (String(b.accessCode || "").trim()) {
      const err = await redeemCode(user, b.accessCode);
      if (err) return fail(err);
    }
    await saveUser(user);
    return json({ user: publicUser(user) }, 201, { "Set-Cookie": sessionCookie(email) });
  }

  if (action === "login") {
    const user = await getUser(b.email);
    if (!user || !checkPassword(String(b.password || ""), user.passwordHash)) {
      return fail("Email or password is incorrect.", 401);
    }
    return json({ user: publicUser(user) }, 200, { "Set-Cookie": sessionCookie(user.email) });
  }

  if (action === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
  }

  if (action === "redeem") {
    const user = await currentUser(req);
    if (!user) return fail("Please log in first.", 401);
    const err = await redeemCode(user, b.accessCode);
    if (err) return fail(err);
    await saveUser(user);
    return json({ user: publicUser(user) });
  }

  return fail("Not found", 404);
};

export const config = {
  path: ["/api/training/signup", "/api/training/login", "/api/training/logout", "/api/training/redeem"],
};
