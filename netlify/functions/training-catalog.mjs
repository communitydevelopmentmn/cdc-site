// GET /api/training/catalog — public course list (no lesson text, no quiz answers),
// the 245I.05 requirement map, and the trainer name/credentials printed on
// certificates (245I.05, subd. 2(a)(3)).
import { json } from "../lib/core.mjs";
import { catalog, requirements } from "../content/index.mjs";

export default async () =>
  json({
    price: { amount: 0, free: true },
    provider: {
      name: "Community Development Center",
      trainerName: process.env.TRAINER_NAME || "",
      trainerCredentials: process.env.TRAINER_CREDENTIALS || "",
    },
    categories: catalog(),
    requirements: requirements(),
  });

export const config = { path: "/api/training/catalog" };
