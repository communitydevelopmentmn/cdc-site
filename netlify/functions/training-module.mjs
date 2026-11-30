// GET  /api/training/module?id=ce1             lesson content for a learner with access
// POST /api/training/heartbeat {id}            records one minute of active study time
// POST /api/training/quiz {id, answers:[...]}  grades the competency check on the server
import { json, fail, body, currentUser, saveUser, hasAccess, accessType, HEARTBEAT_SECONDS } from "../lib/core.mjs";
import { getModule, lesson } from "../content/index.mjs";

const PASS = 0.8;

export default async (req) => {
  const user = await currentUser(req);
  if (!user) return fail("Please log in.", 401);
  if (!hasAccess(user)) {
    return fail(
      accessType(user) === "pending"
        ? "Your access request is waiting for approval. We will email you when it is approved."
        : "Your access to the trainings is paused. Email admin@communitydevelopment.center to restore it.",
      403
    );
  }

  const url = new URL(req.url);
  const path = url.pathname;
  const b = req.method === "POST" ? await body(req) : {};
  const m = getModule(req.method === "GET" ? url.searchParams.get("id") : b.id);
  if (!m) return fail("Module not found.", 404);

  user.inProgress = user.inProgress || {};
  const now = Date.now();
  const start = () => ({ seconds: 0, startedAt: new Date(now).toISOString(), lastBeat: 0, attempts: 0 });

  if (req.method === "GET" && path.endsWith("/module")) {
    if (!user.inProgress[m.id]) {
      user.inProgress[m.id] = start();
      await saveUser(user);
    }
    return json({ module: lesson(m), progress: { seconds: user.inProgress[m.id].seconds } });
  }

  if (req.method === "POST" && path.endsWith("/heartbeat")) {
    const p = user.inProgress[m.id] || (user.inProgress[m.id] = start());
    const cap = m.minutes * 60;
    // At most one minute of credit per heartbeat; heartbeats sent faster than ~1/minute are ignored.
    if (now - (p.lastBeat || 0) >= (HEARTBEAT_SECONDS - 5) * 1000) {
      p.seconds = Math.min(cap, (p.seconds || 0) + HEARTBEAT_SECONDS);
      p.lastBeat = now;
      await saveUser(user);
    }
    return json({ seconds: p.seconds, cap });
  }

  if (req.method === "POST" && path.endsWith("/quiz")) {
    const answers = Array.isArray(b.answers) ? b.answers : [];
    if (answers.length !== m.quiz.length || answers.some((a) => a === null || a === undefined || a === "")) {
      return fail("Answer every question before submitting.");
    }
    const results = m.quiz.map((q, i) => ({
      correct: Number(answers[i]) === q.answer,
      answer: q.answer,
      explain: q.explain,
    }));
    const right = results.filter((r) => r.correct).length;
    const score = right / m.quiz.length;
    const passed = score >= PASS;
    const p = user.inProgress[m.id] || start();
    p.attempts = (p.attempts || 0) + 1;
    let completion = null;
    if (passed) {
      completion = {
        id: `${m.id}-${now.toString(36)}`,
        moduleId: m.id,
        title: m.title,
        category: m.category,
        citation: m.citation,
        startedAt: p.startedAt,
        completedAt: new Date(now).toISOString(),
        score: Math.round(score * 100),
        attempts: p.attempts,
        creditedMinutes: Math.min(m.minutes, Math.round((p.seconds || 0) / 60)),
        maxMinutes: m.minutes,
      };
      user.completions = [...(user.completions || []), completion];
      delete user.inProgress[m.id]; // a retake (e.g. next year's refresher) starts fresh
    } else {
      user.inProgress[m.id] = p;
    }
    await saveUser(user);
    // Correct answers are revealed only after passing, so the quiz can't be farmed.
    return json({
      passed,
      score: Math.round(score * 100),
      correct: right,
      total: m.quiz.length,
      results: passed ? results : results.map((r) => ({ correct: r.correct })),
      completion,
    });
  }

  return fail("Not found", 404);
};

export const config = { path: ["/api/training/module", "/api/training/heartbeat", "/api/training/quiz"] };
