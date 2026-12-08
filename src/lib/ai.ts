// AI helper: uses Gemini when VITE_GEMINI_API_KEY is set, otherwise falls back
// to a built-in offline "demo AI" so the live site always works.

const API_KEY: string = (import.meta.env.VITE_GEMINI_API_KEY as string) || '';
const MODEL: string = (import.meta.env.VITE_GEMINI_MODEL as string) || 'gemini-2.5-flash';

export const AI_MODE: 'gemini' | 'demo' = API_KEY ? 'gemini' : 'demo';

interface CallArgs {
  prompt: string;
  systemInstruction?: string;
  responseSchema?: unknown;
}

export async function callGemini({ prompt, systemInstruction, responseSchema }: CallArgs): Promise<any> {
  if (!API_KEY) {
    await new Promise((r) => setTimeout(r, 700)); // feel like a real call
    return demoAI(prompt, Boolean(responseSchema));
  }

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(systemInstruction && { systemInstruction: { parts: [{ text: systemInstruction }] } }),
    ...(responseSchema && {
      generationConfig: { responseMimeType: 'application/json', responseSchema }
    })
  };

  const delays = [1000, 2000, 4000];
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini');
      return responseSchema ? JSON.parse(text) : text;
    } catch (err) {
      lastError = err;
      if (attempt < delays.length) await new Promise((res) => setTimeout(res, delays[attempt]));
    }
  }
  throw lastError;
}

// ---------------------------------------------------------------------------
// Offline demo AI (rule-based). Not real AI, but gives sensible output.
// ---------------------------------------------------------------------------
const NEG = ['struggl', 'missed', 'late', 'poor', 'behind', 'issue', 'concern', 'declin', 'unreliable', 'back on track', 'weak', 'fail'];
const POS = ['strong', 'great', 'exceptional', 'excellent', 'ahead', 'consistent', 'proactive', 'outstanding', 'reliable', 'high'];

function demoAI(prompt: string, structured: boolean): any {
  if (structured) return demoConsistency(prompt);
  if (prompt.startsWith('Summarize the last')) return demoTrend(prompt);
  return demoHr(prompt);
}

function demoConsistency(prompt: string) {
  const num = (label: string) => Number(new RegExp(`${label}: (\\d)/5`).exec(prompt)?.[1] ?? 3);
  const avg = (num('Output Quality') + num('Attendance') + num('Teamwork')) / 3;
  const comment = (/Written Comment: "([\s\S]*)"/.exec(prompt)?.[1] ?? '').toLowerCase();
  const neg = NEG.filter((w) => comment.includes(w)).length;
  const pos = POS.filter((w) => comment.includes(w)).length;

  if (avg >= 4 && neg > pos) {
    return {
      isConsistent: false,
      flagReason: `Scores average ${avg.toFixed(1)}/5 but the comment reads as critical.`,
      suggestion: 'Either lower the scores to reflect the concerns, or add the positives that justify high scores.'
    };
  }
  if (avg <= 2.5 && pos > neg) {
    return {
      isConsistent: false,
      flagReason: `Scores average ${avg.toFixed(1)}/5 but the comment reads as positive.`,
      suggestion: 'Raise the scores, or explain the specific gaps behind the low ratings.'
    };
  }
  if (comment.split(/\s+/).length < 6) {
    return {
      isConsistent: false,
      flagReason: 'The comment is very short and does not explain the scores.',
      suggestion: 'Add a concrete example of what went well or what needs to improve.'
    };
  }
  return {
    isConsistent: true,
    flagReason: 'Scores and written feedback are aligned in tone.',
    suggestion: ''
  };
}

function demoTrend(prompt: string) {
  const rows = [...prompt.matchAll(/- (.+?): Output Quality (\d)\/5, Attendance (\d)\/5, Teamwork (\d)\/5 \(Avg ([\d.]+)\)/g)].map(
    (m) => ({ month: m[1], o: +m[2], a: +m[3], t: +m[4], avg: +m[5] })
  );
  if (!rows.length) return 'Not enough review data yet to summarize a trend.';
  const latest = rows[0];
  const oldest = rows[rows.length - 1];
  const delta = latest.avg - oldest.avg;
  const dims = [
    { n: 'output quality', v: latest.o },
    { n: 'attendance', v: latest.a },
    { n: 'teamwork', v: latest.t }
  ].sort((x, y) => y.v - x.v);
  const strongest = dims[0];
  const weakest = dims[dims.length - 1];
  const direction = delta > 0.2 ? 'trending upward' : delta < -0.2 ? 'dipping slightly' : 'steady';
  return `Over the last ${rows.length} months your average has been ${direction}, landing at ${latest.avg.toFixed(1)}/5 in ${latest.month}. Your strongest area is ${strongest.n} (${strongest.v}/5), which your manager has consistently noticed. Nice work keeping that momentum. For your next step, focus on ${weakest.n} (${weakest.v}/5): pick one concrete habit this month and ask your manager for feedback at the mid-month check-in.`;
}

function demoHr(prompt: string) {
  let team: any[] = [];
  try {
    const json = /Team Data \(\d+ employees\):\n([\s\S]*?)\n\nManager Question:/.exec(prompt)?.[1];
    team = json ? JSON.parse(json) : [];
  } catch { /* ignore */ }
  const q = (/Manager Question: "([\s\S]*?)"\n/.exec(prompt)?.[1] ?? '').toLowerCase();
  const avgOf = (e: any) => {
    const r = e.recentReviews?.[0];
    return r ? (r.output + r.attendance + r.teamwork) / 3 : 0;
  };
  const list = (arr: any[], fmt: (e: any) => string) => (arr.length ? arr.map((e) => `• ${fmt(e)}`).join('\n') : '• None');

  if (/(not|n't|yet|pending|hasn|missing).*review|review.*(pending|missing)|pending/.test(q)) {
    const p = team.filter((e) => !e.reviewedInDec2026);
    return `${p.length} of ${team.length} employees still need a December 2026 review:\n${list(p, (e) => `${e.name} (${e.dept})`)}`;
  }
  if (/support|struggl|help|low|risk|concern|worst|attention/.test(q)) {
    const low = team.filter((e) => avgOf(e) > 0 && avgOf(e) < 3.5).sort((a, b) => avgOf(a) - avgOf(b));
    return `Based on each person's latest review, these people may need support:\n${list(low, (e) => `${e.name} (${e.dept}) – latest avg ${avgOf(e).toFixed(1)}/5`)}`;
  }
  if (/top|best|star|high|strong|excel/.test(q)) {
    const top = [...team].filter((e) => avgOf(e) > 0).sort((a, b) => avgOf(b) - avgOf(a)).slice(0, 5);
    return `Top performers by latest average score:\n${list(top, (e) => `${e.name} (${e.dept}) – ${avgOf(e).toFixed(1)}/5`)}`;
  }
  const reviewed = team.filter((e) => e.reviewedInDec2026).length;
  const overall = team.length ? team.reduce((s, e) => s + avgOf(e), 0) / team.length : 0;
  return `Quick snapshot: ${reviewed} of ${team.length} employees are reviewed for December 2026, and the team's average latest score is ${overall.toFixed(1)}/5.\nTry asking: "Who hasn't been reviewed?", "Who needs support?" or "Who are the top performers?"`;
}
