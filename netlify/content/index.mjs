// Registry of every training module. Add a new module file here to publish it.
import or1 from "./modules/or1-vulnerable-adult-reporting.mjs";
import or2 from "./modules/or2-maltreatment-of-minors-reporting.mjs";
import or3 from "./modules/or3-client-rights-privacy-emergencies.mjs";
import or4 from "./modules/or4-boundaries-and-readiness.mjs";
import ce1 from "./modules/ce1-armhs-standards-documentation.mjs";
import ce2 from "./modules/ce2-rehabilitation-skill-building.mjs";
import ce3 from "./modules/ce3-mental-illness-recovery.mjs";
import ce4 from "./modules/ce4-crisis-deescalation-suicide.mjs";
import ce5 from "./modules/ce5-co-occurring-disorders.mjs";
import ce6 from "./modules/ce6-psychotropic-medications.mjs";
import ce7 from "./modules/ce7-trauma-informed-care.mjs";
import ce8 from "./modules/ce8-culturally-responsive-practice.mjs";
import ce9 from "./modules/ce9-ethics-boundaries-safety.mjs";
import ce10 from "./modules/ce10-housing-benefits-navigation.mjs";

export const CATEGORIES = [
  {
    id: "orientation",
    title: "Orientation & Annual Required Training",
    description:
      "Required before or within 72 hours of a new staff person's first client contact. Mandated reporting, client rights, privacy and emergency procedures repeat every year.",
    citation: "Minn. Stat. 245I.05, subd. 3(a)-(b) and 4(a)",
  },
  {
    id: "ce30",
    title: "30-Hour Biennial Continuing Education",
    description:
      "Every staff person qualified under 245I.04 who is not a mental health professional needs 30 hours of training every two years. These modules plus two years of the annual refreshers add up to 30 hours.",
    citation: "Minn. Stat. 245I.05, subd. 4(b)",
  },
];

// Spread correct answers evenly across A-D so a quiz can't be passed by always guessing
// the same letter. Deterministic (seeded by module id + question number), so the order
// is the same for every learner and every page load; answer indexes are remapped.
function seeded(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}
function balanceQuiz(m) {
  m.quiz = m.quiz.map((q, i) => {
    const n = q.options.length;
    // Options like "All of the above" must stay last, so leave those questions alone.
    if (q.options.some((o) => /\b(all|none|both) of the (above|options)\b/i.test(o))) return q;
    const target = (i + m.id.length) % n; // rotate target slot A, B, C, D...
    const rand = seeded(`${m.id}:${i}`);
    const others = q.options.map((o, j) => j).filter((j) => j !== q.answer).sort(() => rand() - 0.5);
    const order = [...others.slice(0, target), q.answer, ...others.slice(target)];
    return { ...q, options: order.map((j) => q.options[j]), answer: target };
  });
  return m;
}

export const MODULES = [or1, or2, or3, or4, ce1, ce2, ce3, ce4, ce5, ce6, ce7, ce8, ce9, ce10]
  .map(balanceQuiz)
  .sort((a, b) => (a.category === b.category ? a.order - b.order : a.category === "orientation" ? -1 : 1));

export function getModule(id) {
  return MODULES.find((m) => m.id === id) || null;
}

// Public listing: no lesson text, no quiz answers.
export function catalog() {
  return CATEGORIES.map((c) => ({
    ...c,
    modules: MODULES.filter((m) => m.category === c.id).map((m) => ({
      id: m.id,
      title: m.title,
      minutes: m.minutes,
      frequency: m.frequency,
      citation: m.citation,
      summary: m.summary,
      objectives: m.objectives,
      questions: m.quiz.length,
    })),
  }));
}

// Lesson for an authorized learner: everything except the answer key.
export function lesson(m) {
  return {
    id: m.id,
    category: m.category,
    title: m.title,
    minutes: m.minutes,
    frequency: m.frequency,
    citation: m.citation,
    summary: m.summary,
    objectives: m.objectives,
    sections: m.sections,
    activities: m.activities || [],
    quiz: m.quiz.map((q) => ({ q: q.q, options: q.options })),
    sources: m.sources || [],
  };
}
