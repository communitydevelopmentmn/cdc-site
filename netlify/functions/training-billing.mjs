// POST /api/training/checkout -> Stripe Checkout URL for the $30/year subscription
// POST /api/training/portal   -> Stripe Customer Portal URL (update card, cancel)
import { json, fail, currentUser, saveUser, stripe, env, linkCustomer, siteUrl, hasAccess } from "../lib/core.mjs";

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const user = await currentUser(req);
  if (!user) return fail("Please log in or create an account first.", 401);
  const action = new URL(req.url).pathname.split("/").pop();
  const base = siteUrl(req);

  try {
    if (!user.stripeCustomerId) {
      const customer = await stripe("POST", "customers", {
        email: user.email,
        name: user.name,
        metadata: { training_email: user.email, organization: user.organization || "" },
      });
      user.stripeCustomerId = customer.id;
      await linkCustomer(customer.id, user.email);
      await saveUser(user);
    }

    if (action === "checkout") {
      if (hasAccess(user)) return fail("You already have access.", 409);
      const session = await stripe("POST", "checkout/sessions", {
        mode: "subscription",
        customer: user.stripeCustomerId,
        client_reference_id: user.email,
        line_items: { 0: { price: env("STRIPE_PRICE_ID"), quantity: 1 } },
        subscription_data: { metadata: { training_email: user.email } },
        allow_promotion_codes: "true",
        success_url: `${base}/training-portal.html?checkout=success`,
        cancel_url: `${base}/trainings.html?checkout=cancelled`,
      });
      return json({ url: session.url });
    }

    if (action === "portal") {
      const session = await stripe("POST", "billing_portal/sessions", {
        customer: user.stripeCustomerId,
        return_url: `${base}/training-portal.html`,
      });
      return json({ url: session.url });
    }
  } catch (e) {
    console.error("Stripe error:", e.message);
    return fail("Payments are temporarily unavailable. Please try again later.", 502);
  }
  return fail("Not found", 404);
};

export const config = { path: ["/api/training/checkout", "/api/training/portal"] };
