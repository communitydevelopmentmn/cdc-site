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
      "Continuing education for unlicensed ARMHS staff working under a mental health professional's treatment supervision. Every staff person qualified under 245I.04 who is not a mental health professional needs 30 hours of training every two years. These modules plus two years of the annual refreshers add up to 30 hours.",
    citation: "Minn. Stat. 245I.05, subd. 4(b)",
  },
];

// Which Minn. Stat. 245I.05 training requirement(s) each module documents. Shown in the
// catalog and printed on certificates so employers can match them to their training plan.
export const MEETS = {
  or1: ["245I.05, subd. 3(a)(1): vulnerable adult maltreatment (245A.65, subd. 3), within 72 hours of first direct contact", "245I.05, subd. 4(a): annual training"],
  or2: ["245I.05, subd. 3(a)(2): maltreatment of minors reporting (ch. 260E), within 72 hours of first direct contact", "245I.05, subd. 4(a): annual training"],
  or3: ["245I.05, subd. 3(b)(1)-(3): client rights (245I.12), Minnesota Health Records Act and privacy, emergency procedures, before first direct contact", "245I.05, subd. 4(a): annual training"],
  or4: ["245I.05, subd. 3(b)(5): professional boundaries, before first direct contact", "Supports 245I.05, subd. 3(b)(4) and (6): job duties, program policies and each client's needs, which the employer must complete"],
  ce1: ["245I.05, subd. 3(d)(2): person-centered individual treatment plans, within 90 days of first adult client contact", "245I.05, subd. 4(b): 30 hours every two years"],
  ce2: ["245I.05, subd. 4(b): 30 hours every two years"],
  ce3: ["245I.05, subd. 3(c)(1)-(2): mental illnesses; client recovery and resiliency (pre-service topics)", "245I.05, subd. 4(b): 30 hours every two years"],
  ce4: ["245I.05, subd. 3(c)(3): mental health de-escalation techniques (pre-service topic)", "245I.05, subd. 4(b): 30 hours every two years"],
  ce5: ["245I.05, subd. 3(c)(4): co-occurring mental illness and substance use disorders (pre-service topic)", "245I.05, subd. 3(d)(3): co-occurring substance use disorders, within 90 days", "245I.05, subd. 4(b): 30 hours every two years"],
  ce6: ["245I.05, subd. 3(c)(5): psychotropic medications and side effects, including tardive dyskinesia (pre-service topic)", "245I.05, subd. 5(a): topics for staff who observe self-administration (not medication administration training under subd. 5(b))", "245I.05, subd. 4(b): 30 hours every two years"],
  ce7: ["245I.05, subd. 3(d)(1): trauma-informed care and secondary trauma, within 90 days of first adult client contact", "245I.05, subd. 4(b): 30 hours every two years"],
  ce8: ["245I.05, subd. 3(d)(4): culturally responsive treatment practices, within 90 days of first adult client contact", "245I.05, subd. 4(b): 30 hours every two years"],
  ce9: ["245I.05, subd. 4(b): 30 hours every two years", "Refresher for 245I.05, subd. 3(b)(5): professional boundaries"],
  ce10: ["245I.05, subd. 4(b): 30 hours every two years"],
};

// The statute's training requirements, and which modules address each one.
export const REQUIREMENTS = [
  { req: "Within 72 hours of first direct contact", cite: "245I.05, subd. 3(a)", who: "All staff", modules: ["or1", "or2"], note: "" },
  { req: "Before first direct contact", cite: "245I.05, subd. 3(b)", who: "All staff", modules: ["or3", "or4"], note: "The employer must also cover its own job duties, policies and each client's specific needs." },
  { req: "30 hours of pre-service training before first direct contact", cite: "245I.05, subd. 3(c)", who: "Mental health rehabilitation workers, mental health behavioral aides, and behavioral health practitioners who qualify under 245I.04, subd. 4 routes that require it", modules: ["ce3", "ce4", "ce5", "ce6"], note: "These modules cover all five required topics in about 10 hours. The employer must document the rest of the 30 hours." },
  { req: "Within 90 days of first adult client contact", cite: "245I.05, subd. 3(d)", who: "Behavioral health practitioners, certified peer specialists, mental health rehabilitation workers", modules: ["ce7", "ce1", "ce5", "ce8"], note: "" },
  { req: "Every year", cite: "245I.05, subd. 4(a)", who: "All staff with direct client contact", modules: ["or1", "or2", "or3"], note: "" },
  { req: "30 hours every two years", cite: "245I.05, subd. 4(b)", who: "Every staff person qualified under 245I.04 who is not a mental health professional", modules: ["ce1", "ce2", "ce3", "ce4", "ce5", "ce6", "ce7", "ce8", "ce9", "ce10", "or1", "or2", "or3"], note: "24 hours of modules plus two years of the 3-hour annual refreshers. Topics must fit the employer's training plan." },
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
      meets: MEETS[m.id] || [],
      questions: m.quiz.length,
    })),
  }));
}

export function requirements() {
  return REQUIREMENTS.map((r) => ({
    ...r,
    modules: r.modules.map((id) => {
      const m = MODULES.find((x) => x.id === id);
      return { id, title: m.title, minutes: m.minutes };
    }),
  }));
}

// Lesson for an authorized learner: everything except the answer key.
// Narrated training videos (MP4 + WebVTT captions) in /training-videos/, shown at the top of
// each module's lesson page. Keyed by module id; a module may have more than one video.
export const VIDEOS = {
  or1: [{ file: "or1-1-vulnerable-adult-reporting", title: "Vulnerable Adult Maltreatment Reporting" }],
  or2: [{ file: "or2-1-maltreatment-of-minors", title: "Maltreatment of Minors: Mandated Reporting" }],
  or3: [
    { file: "or3-1-client-rights", title: "Client Rights in ARMHS" },
    { file: "or3-2-privacy-emergencies", title: "Health Records Privacy and Emergency Procedures" },
  ],
  or4: [{ file: "or4-1-boundaries-readiness", title: "Professional Boundaries and Readiness" }],
  ce1: [{ file: "ce1-1-standards-documentation", title: "ARMHS Service Standards and Documentation" }],
  ce2: [{ file: "ce2-1-skill-building", title: "Rehabilitation Skill-Building Methods" }],
  ce3: [{ file: "ce3-1-mental-illness-recovery", title: "Mental Illness, Recovery and Resiliency" }],
  ce4: [{ file: "ce4-1-crisis-deescalation", title: "Crisis Prevention, De-escalation and Suicide Risk" }],
  ce5: [{ file: "ce5-1-co-occurring", title: "Co-Occurring Substance Use Disorders" }],
  ce6: [{ file: "ce6-1-medications", title: "Psychotropic Medications and Tardive Dyskinesia" }],
  ce7: [{ file: "ce7-1-trauma-informed-care", title: "Trauma-Informed Care and Secondary Trauma" }],
  ce8: [{ file: "ce8-1-culturally-responsive", title: "Culturally Responsive Practice" }],
  ce9: [{ file: "ce9-1-ethics-safety", title: "Ethics, Boundaries and Community-Based Safety" }],
  ce10: [{ file: "ce10-1-housing-benefits", title: "Housing Stability and Benefits Navigation" }],
};

export function lesson(m) {
  return {
    videos: (VIDEOS[m.id] || []).map((v) => ({ title: v.title, src: `/training-videos/${v.file}.mp4`, captions: `/training-videos/${v.file}.vtt` })),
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
