// POST /api/training/admin  (header X-Admin-Password)
// actions: createCodes {count, note}, listCodes, revokeCode {code}, listLearners,
//          revokeEmployee {email}, restoreEmployee {email}, resetPassword {email}
import crypto from "node:crypto";
import {
  json, fail, body, env, newCode, saveToken, getToken, listTokens, listUsers, getUser, saveUser,
  hashPassword, hasAccess, accessType,
} from "../lib/core.mjs";

function authorized(req) {
  const given = Buffer.from(req.headers.get("x-admin-password") || "");
  const real = Buffer.from(env("ADMIN_PASSWORD"));
  return given.length === real.length && crypto.timingSafeEqual(given, real);
}

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  if (!authorized(req)) return fail("Wrong admin password.", 401);
  const b = await body(req);

  switch (b.action) {
    case "createCodes": {
      const count = Math.min(Math.max(parseInt(b.count, 10) || 1, 1), 50);
      const codes = [];
      for (let i = 0; i < count; i++) {
        const t = {
          code: newCode(),
          note: String(b.note || "").slice(0, 120),
          createdAt: new Date().toISOString(),
          redeemedBy: null,
          redeemedAt: null,
          revokedAt: null,
        };
        await saveToken(t);
        codes.push(t);
      }
      return json({ codes });
    }
    case "listCodes":
      return json({ codes: (await listTokens()).sort((x, y) => y.createdAt.localeCompare(x.createdAt)) });
    case "revokeCode": {
      const t = await getToken(String(b.code || "").trim().toUpperCase());
      if (!t) return fail("Code not found.", 404);
      t.revokedAt = new Date().toISOString();
      await saveToken(t);
      if (t.redeemedBy) {
        const u = await getUser(t.redeemedBy);
        if (u?.employee) {
          u.employee.revokedAt = t.revokedAt;
          await saveUser(u);
        }
      }
      return json({ code: t });
    }
    case "listLearners": {
      const users = await listUsers();
      return json({
        learners: users.map((u) => ({
          email: u.email,
          name: u.name,
          organization: u.organization,
          role: u.role || "",
          createdAt: u.createdAt,
          access: hasAccess(u),
          type: accessType(u),
          employeeCode: u.employee?.code || "",
          completions: u.completions || [],
        })),
      });
    }
    case "approveAccess":
    case "revokeAccess":
    case "restoreAccess":
    case "revokeEmployee":
    case "restoreEmployee": {
      const u = await getUser(b.email);
      if (!u) return fail("Learner not found.", 404);
      const revoke = b.action.startsWith("revoke") ? new Date().toISOString() : null;
      if (!u.freeAccess && !u.employee) u.freeAccess = { requestedAt: u.createdAt, approvedAt: null, revokedAt: null };
      if (u.freeAccess) {
        u.freeAccess.revokedAt = revoke;
        if (!revoke && !u.freeAccess.approvedAt) u.freeAccess.approvedAt = new Date().toISOString();
      }
      if (u.employee) u.employee.revokedAt = revoke;
      await saveUser(u);
      return json({ ok: true });
    }
    case "resetPassword": {
      const u = await getUser(b.email);
      if (!u) return fail("Learner not found.", 404);
      const temp = crypto.randomBytes(6).toString("base64url");
      u.passwordHash = hashPassword(temp);
      await saveUser(u);
      return json({ temporaryPassword: temp });
    }
    default:
      return fail("Unknown action.");
  }
};

export const config = { path: "/api/training/admin" };
