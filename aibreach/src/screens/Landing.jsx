import { useState } from 'react';
import { Confirm, Icon, LaserGrid } from '../ui.jsx';

export default function Landing({ state, dispatch }) {
  const [leaving, setLeaving] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const inProgress = !!state.team && !state.finished;

  const start = () => {
    if (leaving) return;
    setLeaving(true);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      if (state.team && !state.finished) dispatch({ type: 'resume' });
      else if (state.finished) dispatch({ type: 'reset', screen: 'briefing' });
      else dispatch({ type: 'go', screen: 'briefing' });
    }, reduce ? 0 : 420);
  };

  return (
    <div className={`landing${leaving ? ' leaving' : ''}`}>
      <LaserGrid />
      <div className="scanline" />
      <div className="annot tl">NEXORA Technologies · <b>AI security assessment</b></div>
      <div className="annot tr">Engagement <b>OP-NX/26</b></div>
      <div className="annot bl">Classification · <b>Restricted</b></div>
      <main className="hero">
        <div className="status">{inProgress ? `OPERATION ACTIVE · TEAM ${state.team.toUpperCase()}` : 'RED TEAM CONSOLE · READY FOR ENGAGEMENT'}</div>
        <div className="sub">ADVERSARIAL AI SECURITY OPERATIONS</div>
        <h1>
          <span className="l1">OPERATION:</span>
          <span className="l2 glitch" data-text="AI BREACH">AI BREACH</span>
        </h1>
        <div className="rule" />
        <div className="cta">
          <button className="startbtn" onClick={start} autoFocus>
            <span className="pr" aria-hidden="true">&gt;_</span>
            {inProgress ? 'RESUME OPERATION' : 'START MISSION'}
            <Icon name="arrow" size={16} />
          </button>
          {inProgress && (
            <button className="linkbtn" onClick={() => setConfirmNew(true)}>
              Start a new operation instead
            </button>
          )}
        </div>
      </main>
      <div className="corner">
        <button className="btn sm ghost" onClick={() => dispatch({ type: 'go', screen: 'leaderboard' })}>
          <Icon name="trophy" size={15} /> Leaderboard
        </button>
      </div>
      {confirmNew && (
        <Confirm
          title="Abandon the current operation?"
          body={`Team ${state.team}'s run is in progress and will be discarded. It will not appear on the leaderboard.`}
          confirmLabel="Abandon and start new"
          danger
          onCancel={() => setConfirmNew(false)}
          onConfirm={() => {
            setConfirmNew(false);
            dispatch({ type: 'reset', screen: 'briefing' });
          }}
        />
      )}
    </div>
  );
}
