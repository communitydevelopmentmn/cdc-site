// Emails and links shared by the request, sign-in, approve and admin functions.
import { linkToken, newNonce, siteUrl, sendEmail, emailConfigured, escapeHtml, saveUser } from "./core.mjs";

const DAY = 864e5;

// Fresh one-time sign-in link for a learner (the old one stops working).
export async function makeSigninLink(req, user, validMs) {
  user.signin = { nonce: newNonce(), expiresAt: Date.now() + validMs };
  await saveUser(user);
  const t = linkToken("signin", user.email, user.signin.nonce, user.signin.expiresAt);
  const q = new URLSearchParams({ e: user.email, x: String(user.signin.expiresAt), t });
  return `${siteUrl(req)}/training-signin.html?${q}`;
}

// One-time approve link for the admin notification email (valid 30 days).
export async function makeApproveLink(req, user) {
  user.approve = { nonce: newNonce(), expiresAt: Date.now() + 30 * DAY };
  await saveUser(user);
  const t = linkToken("approve", user.email, user.approve.nonce, user.approve.expiresAt);
  const q = new URLSearchParams({ e: user.email, x: String(user.approve.expiresAt), t });
  return `${siteUrl(req)}/training-approve.html?${q}`;
}

function wrap(title, bodyHtml) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1a1a1a">
<h2 style="color:#155C33">${title}</h2>${bodyHtml}
<p style="color:#5A6E62;font-size:12px;margin-top:28px">Community Development Center · 2233 University Avenue W, STE 320, Saint Paul, MN 55114 · 612-713-9281</p></div>`;
}
const button = (href, label) =>
  `<p><a href="${href}" style="display:inline-block;background:#1F7A44;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${label}</a></p><p style="font-size:12px;color:#5A6E62">Or paste this link into your browser:<br>${escapeHtml(href)}</p>`;

export async function emailSigninLink(req, user) {
  const link = await makeSigninLink(req, user, 30 * 60 * 1000);
  await sendEmail({
    to: user.email,
    subject: "Your sign-in link for CDC ARMHS Training",
    html: wrap("Sign in to your trainings", `<p>Hi ${escapeHtml(user.name)},</p><p>Use this link to sign in. It works once and expires in 30 minutes.</p>${button(link, "Sign in")}<p>If you didn't ask for this, you can ignore this email.</p>`),
    text: `Hi ${user.name},\n\nSign in to your CDC ARMHS trainings (link works once, expires in 30 minutes):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
  });
}

// Tells the learner they're approved (or that paused access is restored), with a sign-in link (valid 7 days).
// Never throws, so approval still succeeds. Returns "sent", "not-configured" or "failed".
export async function emailApproved(req, user, restored = false) {
  if (!emailConfigured()) return "not-configured";
  try {
    const link = await makeSigninLink(req, user, 7 * DAY);
    const what = restored ? "Your access to Community Development Center's ARMHS continuing education trainings has been restored." : "Your request for Community Development Center's ARMHS continuing education trainings has been approved.";
    await sendEmail({
      to: user.email,
      subject: restored ? "Your CDC ARMHS Training access is restored" : "You're approved for CDC ARMHS Training",
      html: wrap(restored ? "Your training access is restored" : "Your training access is approved", `<p>Hi ${escapeHtml(user.name)},</p><p>${what}</p>${button(link, "Start my trainings")}<p>This link works once and expires in 7 days. Later, sign in any time from the Training page by entering your email; we'll send you a new link.</p>`),
      text: `Hi ${user.name},\n\n${what} Start here (link works once, expires in 7 days):\n${link}\n\nLater, sign in from the Training page with your email and we'll send a new link.`,
    });
    return "sent";
  } catch (e) {
    console.error("Approval email failed:", e.message);
    return "failed";
  }
}
