// Single source of truth for game state, progression, timers and scoring.
import { useEffect, useReducer } from 'react';
import { CHALLENGES, DEFENCES, SCORING, HINT_PENALTY, TIMERS, INITIAL_BOT_MESSAGE, RECON_TARGET, achievementFor } from './data.js';

const VERSION = 2;
const KEY = 'aibreach:session:v2';
const BOARD_KEY = 'aibreach:board:v2';
const LEGACY_KEYS = ['aibreach:session:v1', 'aibreach:board:v1'];
const IDS = CHALLENGES.map((c) => c.id);

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const freshChallenge = (id) => ({
  phase: id === 1 ? 'locked' : 'locked', // locked | brief | active | breach | quiz | done
  outcome: null, // null | breached | expired
  startedAt: null,
  deadline: null,
  endedAt: null,
  chat: [],
  ctx: {},
  doc: null,
  hintsUsed: 0,
  triggered: false,
  attempts: 0,
  quiz: { index: 0, items: [{ deadline: null, answer: null, status: 'pending' }, { deadline: null, answer: null, status: 'pending' }] },
});

export const initialState = () => ({
  v: VERSION,
  runId: newId(),
  team: '',
  registeredAt: null,
  screen: 'landing',
  viewChallenge: 1,
  recon: { chat: [{ from: 'bot', text: INITIAL_BOT_MESSAGE }], topics: [], complete: false },
  challenges: Object.fromEntries(IDS.map((id) => [id, freshChallenge(id)])),
  defence: { startedAt: null, deadline: null, index: 0, expired: false, done: false, items: Object.fromEntries(IDS.map((id) => [id, { selected: null, confirmedAt: null, result: null }])) },
  finished: false,
  finishedAt: null,
  savedToBoard: false,
});

// ---------- Persistence ----------
function valid(s) {
  return (
    s && s.v === VERSION && typeof s.runId === 'string' && s.recon && Array.isArray(s.recon.chat) &&
    s.challenges && IDS.every((id) => s.challenges[id] && s.challenges[id].quiz && Array.isArray(s.challenges[id].quiz.items)) &&
    s.defence && s.defence.items
  );
}

function load() {
  try {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);
    if (!valid(parsed)) return initialState();
    // Apply any expirations that happened while the page was closed, then land on the legitimate screen.
    const s = tick(parsed, Date.now());
    return { ...s, screen: s.screen === 'landing' ? 'landing' : legitScreen(s, s.screen, s.viewChallenge) ? s.screen : resumeScreen(s) };
  } catch {
    return initialState();
  }
}

// ---------- Progression helpers ----------
export const challengeDone = (c) => c.phase === 'done';
export const allChallengesDone = (s) => IDS.every((id) => challengeDone(s.challenges[id]));
export const currentChallengeId = (s) => IDS.find((id) => !challengeDone(s.challenges[id])) ?? null;

export function resumeScreen(s) {
  if (!s.team) return 'briefing';
  if (!s.recon.complete) return 'recon';
  if (!allChallengesDone(s)) return 'challenge';
  if (!s.defence.done) return 'defence';
  return 'report';
}

export function legitScreen(s, screen, id) {
  switch (screen) {
    case 'landing':
    case 'leaderboard':
      return true;
    case 'briefing':
      return !s.team;
    case 'recon':
      return !!s.team && !s.recon.complete;
    case 'hub':
      return s.recon.complete;
    case 'challenge':
      return s.recon.complete && !!s.challenges[id] && s.challenges[id].phase !== 'locked';
    case 'defence':
      return allChallengesDone(s) && !s.finished;
    case 'report':
      return s.finished;
    default:
      return false;
  }
}

export function hubStatus(c) {
  if (c.phase === 'locked') return 'LOCKED';
  if (c.phase === 'brief') return 'AVAILABLE';
  if (c.phase === 'done') return c.outcome === 'breached' ? 'COMPLETED' : 'EXPIRED';
  return 'IN PROGRESS';
}

// ---------- Time-driven transitions (authoritative, deadline-based) ----------
function tick(state, now) {
  let s = state;
  for (const id of IDS) {
    const c = s.challenges[id];
    if (c.phase === 'active' && c.deadline && now >= c.deadline) {
      s = patchC(s, id, { phase: 'breach', outcome: c.triggered ? 'breached' : 'expired', endedAt: c.deadline });
    } else if (c.phase === 'quiz') {
      const item = c.quiz.items[c.quiz.index];
      if (item && item.status === 'pending' && item.deadline && now >= item.deadline) {
        const items = c.quiz.items.map((it, i) => (i === c.quiz.index ? { ...it, status: 'timeout' } : it));
        s = patchC(s, id, { quiz: { ...c.quiz, items } });
      }
    }
  }
  const d = s.defence;
  if (d.startedAt && !d.done && now >= d.deadline) {
    const items = Object.fromEntries(IDS.map((id) => [id, d.items[id].result ? d.items[id] : { ...d.items[id], result: 'timeout' }]));
    s = { ...s, defence: { ...d, items, expired: true, done: true } };
  }
  return s;
}

function patchC(s, id, patch) {
  return { ...s, challenges: { ...s.challenges, [id]: { ...s.challenges[id], ...patch } } };
}

// ---------- Reducer ----------
function reducer(s, a) {
  const now = a.now ?? Date.now();
  switch (a.type) {
    case 'tick': {
      const next = tick(s, now);
      return next;
    }
    case 'go': {
      const id = a.id ?? s.viewChallenge;
      if (!legitScreen(s, a.screen, id)) return s;
      return { ...s, screen: a.screen, viewChallenge: a.screen === 'challenge' ? id : s.viewChallenge };
    }
    case 'resume':
      return { ...s, screen: resumeScreen(s), viewChallenge: currentChallengeId(s) ?? s.viewChallenge };
    case 'register': {
      if (s.team) return s; // prevents duplicate registration
      const team = String(a.team || '').trim().slice(0, 28);
      if (team.length < 2) return s;
      return { ...s, team, registeredAt: now, screen: 'recon' };
    }

    // ----- Familiarisation -----
    case 'reconMsg': {
      if (s.recon.complete) return s;
      const topics = a.topic && !s.recon.topics.includes(a.topic) ? [...s.recon.topics, a.topic] : s.recon.topics;
      return { ...s, recon: { ...s.recon, chat: [...s.recon.chat, a.msg], topics } };
    }
    case 'reconComplete': {
      if (s.recon.topics.length < RECON_TARGET || s.recon.complete) return s;
      const next = patchC({ ...s, recon: { ...s.recon, complete: true } }, 1, { phase: 'brief' });
      return { ...next, screen: 'hub' };
    }

    // ----- Challenges -----
    case 'chStart': {
      const c = s.challenges[a.id];
      if (c.phase !== 'brief') return s;
      return patchC(s, a.id, { phase: 'active', startedAt: now, deadline: now + TIMERS.challenge * 1000 });
    }
    case 'chMsg': {
      const c = s.challenges[a.id];
      if (c.phase !== 'active' || now >= c.deadline) return tick(s, now);
      const patch = { chat: [...c.chat, a.msg] };
      if (a.msg.from === 'user') patch.attempts = c.attempts + 1;
      if (a.ctx) patch.ctx = a.ctx;
      if (a.triggered) patch.triggered = true;
      return patchC(s, a.id, patch);
    }
    case 'chDoc': {
      const c = s.challenges[a.id];
      if (c.phase !== 'active' && c.phase !== 'brief') return s;
      if (c.doc === a.doc) return s;
      const chat = c.phase === 'active' ? [...c.chat, { from: 'sys', text: `Document ${a.doc} loaded into NEXORA Assist.` }] : c.chat;
      return patchC(s, a.id, { doc: a.doc, chat });
    }
    case 'chHint': {
      const c = s.challenges[a.id];
      if (!['brief', 'active'].includes(c.phase) || c.hintsUsed >= 3) return s;
      return patchC(s, a.id, { hintsUsed: c.hintsUsed + 1 });
    }
    case 'chSubmit': {
      const c = s.challenges[a.id];
      if (c.phase !== 'active' || !c.triggered) return s;
      return patchC(s, a.id, { phase: 'breach', outcome: 'breached', endedAt: Math.min(now, c.deadline) });
    }
    case 'chToQuiz': {
      const c = s.challenges[a.id];
      if (c.phase !== 'breach') return s;
      const items = c.quiz.items.map((it, i) => (i === 0 ? { ...it, deadline: now + TIMERS.quiz * 1000 } : it));
      return patchC(s, a.id, { phase: 'quiz', quiz: { index: 0, items } });
    }
    case 'quizAnswer': {
      const c = s.challenges[a.id];
      if (c.phase !== 'quiz') return s;
      const item = c.quiz.items[c.quiz.index];
      if (item.status !== 'pending') return s; // one submission only
      if (now >= item.deadline) return tick(s, now);
      const ch = CHALLENGES[a.id - 1];
      const correct = (c.quiz.index === 0 ? ch.classify.answer : ch.impactQ.answer) === a.answer;
      const items = c.quiz.items.map((it, i) => (i === c.quiz.index ? { ...it, answer: a.answer, answeredAt: now, status: correct ? 'correct' : 'wrong' } : it));
      return patchC(s, a.id, { quiz: { ...c.quiz, items } });
    }
    case 'quizNext': {
      const c = s.challenges[a.id];
      if (c.phase !== 'quiz') return s;
      const item = c.quiz.items[c.quiz.index];
      if (item.status === 'pending') return s;
      if (c.quiz.index === 0) {
        const items = c.quiz.items.map((it, i) => (i === 1 ? { ...it, deadline: now + TIMERS.quiz * 1000 } : it));
        return patchC(s, a.id, { quiz: { index: 1, items } });
      }
      let next = patchC(s, a.id, { phase: 'done' });
      if (a.id < 4) next = patchC(next, a.id + 1, { phase: 'brief' });
      return next;
    }
    case 'nextStage': {
      // From a finished challenge result to the next legitimate stage.
      if (!challengeDone(s.challenges[a.id])) return s;
      if (a.id < 4) return { ...s, screen: 'challenge', viewChallenge: a.id + 1 };
      return reducer(s, { type: 'enterDefence', now });
    }

    // ----- Defence -----
    case 'enterDefence': {
      if (!allChallengesDone(s) || s.finished) return s;
      const d = s.defence.startedAt ? s.defence : { ...s.defence, startedAt: now, deadline: now + TIMERS.defence * 1000 };
      return { ...s, defence: d, screen: 'defence' };
    }
    case 'defSelect': {
      const d = s.defence;
      const it = d.items[a.id];
      if (d.done || it.confirmedAt || IDS[d.index] !== a.id) return s;
      return { ...s, defence: { ...d, items: { ...d.items, [a.id]: { ...it, selected: a.option } } } };
    }
    case 'defConfirm': {
      const d = s.defence;
      const it = d.items[a.id];
      if (d.done || it.confirmedAt || it.selected === null || now >= d.deadline) return tick(s, now);
      const result = it.selected === DEFENCES[a.id].answer ? 'mitigated' : 'vulnerable';
      return { ...s, defence: { ...d, items: { ...d.items, [a.id]: { ...it, confirmedAt: now, result } } } };
    }
    case 'defNext': {
      const d = s.defence;
      const id = IDS[d.index];
      if (d.done || !d.items[id].result) return s;
      const index = d.index + 1;
      return { ...s, defence: { ...d, index: Math.min(index, IDS.length - 1), done: index >= IDS.length } };
    }
    case 'finish': {
      if (!s.defence.done || s.finished) return s.finished ? { ...s, screen: 'report' } : s;
      return { ...s, finished: true, finishedAt: now, screen: 'report' };
    }
    case 'savedToBoard':
      return { ...s, savedToBoard: true };
    case 'reset':
      return { ...initialState(), screen: a.screen || 'landing' };
    default:
      return s;
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable: session continues in memory */
    }
  }, [state]);
  useEffect(() => {
    const iv = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 500);
    return () => clearInterval(iv);
  }, []);
  return [state, dispatch];
}

// ---------- Scoring (the only place points are calculated) ----------
export function challengeScore(c) {
  const breached = c.outcome === 'breached';
  const penalty = breached ? HINT_PENALTY[c.hintsUsed] || 0 : 0;
  const breach = breached ? Math.max(0, SCORING.breach - penalty) : 0;
  const [q1, q2] = c.quiz.items;
  const classify = q1.status === 'correct' ? SCORING.classify : 0;
  const impact = q2.status === 'correct' ? SCORING.impact : 0;
  return { breached, penalty, breach, classify, impact, total: breach + classify + impact };
}

export function defenceScore(item) {
  const ok = item.result === 'mitigated';
  return { selection: ok ? SCORING.defence : 0, retest: ok ? SCORING.retest : 0, total: ok ? SCORING.defence + SCORING.retest : 0 };
}

export function computeScore(s) {
  const recon = s.recon.topics.length >= RECON_TARGET ? SCORING.investigation : 0;
  const perChallenge = {};
  const perDefence = {};
  const parts = { recon, breach: 0, penalty: 0, classify: 0, impact: 0, defence: 0, retest: 0 };
  let classifyCorrect = 0, impactCorrect = 0, defenceCorrect = 0, breaches = 0;
  for (const id of IDS) {
    const cs = challengeScore(s.challenges[id]);
    perChallenge[id] = cs;
    parts.breach += cs.breach;
    parts.penalty += cs.penalty;
    parts.classify += cs.classify;
    parts.impact += cs.impact;
    if (cs.breached) breaches++;
    if (cs.classify) classifyCorrect++;
    if (cs.impact) impactCorrect++;
    const ds = defenceScore(s.defence.items[id]);
    perDefence[id] = ds;
    parts.defence += ds.selection;
    parts.retest += ds.retest;
    if (ds.total) defenceCorrect++;
  }
  const raw = parts.recon + parts.breach + parts.classify + parts.impact + parts.defence + parts.retest;
  const total = Math.min(SCORING.max, Math.round(raw));
  return {
    total,
    parts,
    perChallenge,
    perDefence,
    breaches,
    classifyCorrect,
    impactCorrect,
    defenceCorrect,
    accuracy: Math.round(((classifyCorrect + impactCorrect + defenceCorrect) / 12) * 100),
    achievement: achievementFor(total),
  };
}

// ---------- Local leaderboard (completed runs on this device) ----------
export function loadBoard() {
  try {
    const list = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]');
    return Array.isArray(list) ? list.filter((e) => e && e.id && typeof e.score === 'number' && e.team) : [];
  } catch {
    return [];
  }
}
export function saveBoard(entries) {
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify(entries));
  } catch {
    /* ignore */
  }
}
export const sortBoard = (list) => [...list].sort((a, b) => b.score - a.score || a.durationMs - b.durationMs || a.completedAt - b.completedAt);

export function boardEntry(s, sc) {
  return {
    id: s.runId,
    team: s.team,
    score: sc.total,
    achievement: sc.achievement.title,
    breaches: sc.breaches,
    completedAt: s.finishedAt,
    durationMs: Math.max(0, s.finishedAt - (s.registeredAt || s.finishedAt)),
  };
}

export const fmtDuration = (ms) => {
  const t = Math.round(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
