// POST /api/training/stripe-webhook — keeps subscription status in sync with Stripe.
// In Stripe, point a webhook endpoint here and subscribe it to:
//   checkout.session.completed, customer.subscription.created,
//   customer.subscription.updated, customer.subscription.deleted
import {
  json, fail, verifyStripeSignature, getUser, saveUser, emailForCustomer, linkCustomer,
  stripe, applySubscription,
} from "../lib/core.mjs";

async function userForCustomer(customerId, fallbackEmail) {
  const email = (await emailForCustomer(customerId)) || fallbackEmail;
  return email ? await getUser(email) : null;
}

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const raw = await req.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set; ignoring webhook.");
    return fail("Webhook not configured", 500);
  }
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature"), secret)) {
    return fail("Invalid signature", 400);
  }
  const event = JSON.parse(raw);
  const obj = event.data?.object || {};

  if (event.type === "checkout.session.completed" && obj.mode === "subscription") {
    const user = await userForCustomer(obj.customer, obj.client_reference_id);
    if (user && obj.subscription) {
      if (!user.stripeCustomerId) {
        user.stripeCustomerId = obj.customer;
        await linkCustomer(obj.customer, user.email);
      }
      applySubscription(user, await stripe("GET", `subscriptions/${obj.subscription}`));
      await saveUser(user);
    }
  }

  if (event.type.startsWith("customer.subscription.")) {
    const user = await userForCustomer(obj.customer, obj.metadata?.training_email);
    if (user) {
      applySubscription(user, obj);
      await saveUser(user);
    }
  }

  return json({ received: true });
};

export const config = { path: "/api/training/stripe-webhook" };
