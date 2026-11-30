// GET /api/training/me — the signed-in learner's account, access and training records.
import { json, fail, currentUser, publicUser } from "../lib/core.mjs";

export default async (req) => {
  if (!process.env.SESSION_SECRET) return fail("Not signed in", 401);
  const user = await currentUser(req);
  if (!user) return fail("Not signed in", 401);
  return json({ user: publicUser(user) });
};

export const config = { path: "/api/training/me" };
