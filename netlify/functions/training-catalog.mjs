// GET /api/training/catalog — public course list (no lesson text, no quiz answers),
// plus the trainer name/credentials printed on certificates (245I.05, subd. 2(a)(3)).
import { json } from "../lib/core.mjs";
import { catalog } from "../content/index.mjs";

export default async () =>
  json({
    price: { amount: 30, interval: "year", currency: "usd" },
    provider: {
      name: "Community Development Center",
      trainerName: process.env.TRAINER_NAME || "",
      trainerCredentials: process.env.TRAINER_CREDENTIALS || "",
    },
    categories: catalog(),
  });

export const config = { path: "/api/training/catalog" };
