import { useEffect, useState } from 'react';
import { CHALLENGES } from './data.js';
import { boardEntry, computeScore, currentChallengeId, loadBoard, saveBoard, useGame } from './store.js';
import { Icon, Logo } from './ui.jsx';
import Landing from './screens/Landing.jsx';
import Briefing from './screens/Briefing.jsx';
import Assistant from './screens/Assistant.jsx';
import Hub from './screens/Hub.jsx';
import Challenge from './screens/Challenge.jsx';
import Defence from './screens/Defence.jsx';
import Report from './screens/Report.jsx';
import Leaderboard from './screens/Leaderboard.jsx';

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const push = (text, pts) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, pts }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  };
  const view = (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <div className="toast" key={t.id}><Icon name="zap" />{t.text}{t.pts ? <b>+{t.pts}</b> : null}</div>)}
    </div>
  );
  return [push, view];
}

function stageLabel(state) {
  if (state.screen === 'leaderboard') return 'Leaderboard';
  if (state.finished) return 'Operation complete';
  if (!state.recon.complete) return 'Phase 1 · Reconnaissance';
  const cur = currentChallengeId(state);
  if (cur) return `Phase 2 · Objective ${cur} of 4`;
  return 'Phase 3 · Defence';
}

export default function App() {
  const [state, dispatch] = useGame();
  const [toast, toastView] = useToasts();
  const [board, setBoard] = useState(loadBoard);
  const sc = computeScore(state);

  // Record a finished run on this device's leaderboard exactly once.
  useEffect(() => {
    if (state.finished && !state.savedToBoard) {
      const entry = boardEntry(state, sc);
      setBoard((prev) => {
        const next = [...prev.filter((e) => e.id !== entry.id), entry];
        saveBoard(next);
        return next;
      });
      dispatch({ type: 'savedToBoard' });
    }
  }, [state.finished, state.savedToBoard]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [state.screen, state.viewChallenge]);

  const clearBoard = () => {
    setBoard([]);
    saveBoard([]);
  };

  if (state.screen === 'landing') {
    return (
      <>
        <Landing state={state} dispatch={dispatch} />
        {toastView}
      </>
    );
  }

  // Milestones for the slim progress indicator.
  const steps = [
    { on: state.recon.complete, cur: state.team && !state.recon.complete },
    ...CHALLENGES.map((c) => {
      const s = state.challenges[c.id];
      return { on: s.phase === 'done' && s.outcome === 'breached', bad: s.phase === 'done' && s.outcome === 'expired', cur: !['locked', 'done'].includes(s.phase) };
    }),
    { on: state.defence.done, cur: state.defence.startedAt && !state.defence.done },
    { on: state.finished },
  ];
  const showOverview = state.recon.complete && !state.finished && state.screen !== 'hub' && state.screen !== 'leaderboard';

  let screen;
  switch (state.screen) {
    case 'briefing':
      screen = <Briefing dispatch={dispatch} />;
      break;
    case 'recon':
      screen = <Assistant state={state} dispatch={dispatch} toast={toast} />;
      break;
    case 'hub':
      screen = <Hub state={state} sc={sc} dispatch={dispatch} />;
      break;
    case 'challenge':
      screen = <Challenge key={state.viewChallenge} id={state.viewChallenge} state={state} sc={sc} dispatch={dispatch} />;
      break;
    case 'defence':
      screen = <Defence state={state} sc={sc} dispatch={dispatch} />;
      break;
    case 'report':
      screen = <Report state={state} sc={sc} dispatch={dispatch} />;
      break;
    case 'leaderboard':
      screen = <Leaderboard state={state} board={board} onClear={clearBoard} dispatch={dispatch} />;
      break;
    default:
      screen = null;
  }

  return (
    <>
      <div className="bggrid" aria-hidden="true" />
      <header className="top">
        <button className="brand" onClick={() => dispatch({ type: 'go', screen: 'landing' })} title="Main screen">
          <Logo /> <span>OPERATION: AI BREACH</span>
        </button>
        {state.team && <div className="team"><Icon name="user" size={15} /> {state.team}</div>}
        {state.team && (
          <div className="stage">
            <small><span>{stageLabel(state)}</span></small>
            <div className="steps" aria-hidden="true">
              {steps.map((s, i) => <i key={i} className={s.on ? 'on' : s.bad ? 'bad' : s.cur ? 'cur' : ''} />)}
            </div>
          </div>
        )}
        {showOverview && (
          <button className="btn sm ghost" onClick={() => dispatch({ type: 'go', screen: 'hub' })}><Icon name="grid" size={15} /> Overview</button>
        )}
        {state.team && <div className="score" aria-live="polite"><span>SCORE</span><b>{sc.total}</b><span>/ 1000</span></div>}
      </header>
      <main className="main" key={`${state.screen}-${state.viewChallenge}`}>{screen}</main>
      {toastView}
    </>
  );
}
