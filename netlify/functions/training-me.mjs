// GET /api/training/me — the signed-in learner's account, access and training records.
import { json, fail, currentUser, publicUser, saveUser, hasAccess, refreshFromStripe } from "../lib/core.mjs";

export default async (req) => {
  const user = await currentUser(req);
  if (!user) return fail("Not signed in", 401);
  // Right after checkout the webhook may not have arrived yet, so ask Stripe directly.
  if (!hasAccess(user) && user.stripeCustomerId) {
    try {
      await refreshFromStripe(user);
      await saveUser(user);
    } catch (e) {
      console.error("Stripe refresh failed:", e.message);
    }
  }
  return json({ user: publicUser(user) });
};

export const config = { path: "/api/training/me" };
