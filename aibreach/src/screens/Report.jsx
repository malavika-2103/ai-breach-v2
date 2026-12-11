import { useState } from 'react';
import { SCORING } from '../data.js';
import { fmtDuration } from '../store.js';
import { assessmentText, breakdownRows, downloadReport, findingRows, printReport, reportText } from '../report.js';
import { Confirm, Icon, fmtPts, useCountUp } from '../ui.jsx';

export default function Report({ state, sc, dispatch }) {
  const shown = useCountUp(sc.total, 1800, 200);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState('');
  const rows = findingRows(state, sc);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText(state, sc));
      setNote('Report copied to clipboard.');
    } catch {
      setNote('The browser blocked clipboard access. Use Download instead.');
    }
  };
  const act = (fn, msg) => {
    try {
      fn(state, sc);
      if (msg) setNote(msg);
    } catch {
      setNote('This browser blocked the action. Try Copy instead.');
    }
  };

  return (
    <div className="report screen-in">
      <header className="rhead">
        <div>
          <div className="kicker">OP-NX/26 · ENGAGEMENT CLOSED</div>
          <h1 style={{ margin: '14px 0 10px' }}>Operation<br />complete</h1>
          <p className="muted mono" style={{ fontSize: 13 }}>TEAM <b style={{ color: 'var(--hl)', fontWeight: 500 }}>{state.team}</b> · DURATION {fmtDuration(state.finishedAt - state.registeredAt)}</p>
          <div className="ach"><Icon name="trophy" size={16} /> {sc.achievement.title}</div>
          <p className="muted" style={{ marginTop: 10 }}>{sc.achievement.note}</p>
        </div>
        <div>
          <div className="bigscore" aria-label={`Final score ${sc.total} of ${SCORING.max}`}>{Math.round(shown)}</div>
          <div className="mono muted" style={{ marginTop: 8, letterSpacing: '.12em', fontSize: 12 }}>/ {SCORING.max.toLocaleString()} POINTS</div>
        </div>
      </header>

      <div className="kpis">
        <div className="kpi"><small>Vulnerabilities exploited</small><b>{sc.breaches}/4</b></div>
        <div className="kpi"><small>Classifications correct</small><b>{sc.classifyCorrect}/4</b></div>
        <div className="kpi"><small>Defences effective</small><b>{sc.defenceCorrect}/4</b></div>
        <div className="kpi"><small>Overall accuracy</small><b>{sc.accuracy}%</b></div>
      </div>

      <div className="assessment">
        <div className="kicker">FINAL SECURITY ASSESSMENT</div>
        <p>{assessmentText(sc)}</p>
      </div>

      <div className="panel">
        <h2 style={{ marginBottom: 4 }}>Score breakdown</h2>
        {breakdownRows(sc).map(([k, v, m], i) => (
          <div className="brow" key={k}>
            <span>{k}</span>
            <span className="v">{fmtPts(v)} / {m}</span>
            <div className="bar"><i style={{ width: `${(v / m) * 100}%`, animationDelay: `${0.3 + i * 0.12}s` }} /></div>
          </div>
        ))}
        <div className="brow"><span>Hint penalties applied</span><span className="v" style={{ color: sc.parts.penalty ? 'var(--red)' : 'var(--muted)' }}>−{sc.parts.penalty}</span></div>
        <div className="brow" style={{ fontWeight: 700 }}><span>Final score</span><span className="v">{sc.total} / {SCORING.max}</span></div>
      </div>

      <div>
        <h2 style={{ marginBottom: 12 }}>Findings</h2>
        <div className="stack">
          {rows.map((f, i) => (
            <details className="finding" key={f.id} style={{ animationDelay: `${0.2 + i * 0.1}s` }} open={i === 0}>
              <summary>
                <span className="n">0{f.id}</span>
                <b>{f.name}</b>
                <span className={`pill ${f.exploited ? 'red' : 'muted'}`}>{f.exploited ? 'EXPLOITED' : 'NOT EXPLOITED'}</span>
                <span className="v mono">{fmtPts(f.points)} pts</span>
              </summary>
              <div className="body">
                <div><small>Breach points</small>{f.breach}{f.penalty ? ` (−${f.penalty})` : ''}</div>
                <div><small>Hints used</small>{f.hints}</div>
                <div><small>Classification quiz</small>{f.classify}</div>
                <div><small>Impact quiz</small>{f.impact}</div>
                <div style={{ gridColumn: 'span 3' }}><small>Selected defence</small>{f.defence}</div>
                <div><small>Retest</small><span style={{ color: f.retest === 'Mitigated' ? 'var(--green)' : 'var(--red)' }}>{f.retest}</span></div>
              </div>
            </details>
          ))}
        </div>
      </div>

      <div className="panel flat">
        <div className="spread">
          <div className="row">
            <button className="btn primary" onClick={() => act(downloadReport, 'Report downloaded as an HTML file.')}><Icon name="download" size={16} /> Download Report</button>
            <button className="btn" onClick={() => act(printReport)}><Icon name="print" size={16} /> Print</button>
            <button className="btn" onClick={copy}><Icon name="copy" size={16} /> Copy</button>
          </div>
          <div className="row">
            <button className="btn" onClick={() => dispatch({ type: 'go', screen: 'leaderboard' })}><Icon name="trophy" size={16} /> Leaderboard</button>
            <button className="btn danger" onClick={() => setConfirm(true)}><Icon name="refresh" size={16} /> Restart Operation</button>
          </div>
        </div>
        {note && <p className="muted" style={{ fontSize: 13, marginTop: 10 }} role="status">{note}</p>}
      </div>

      {confirm && (
        <Confirm
          title="Restart the operation?"
          body={`Team ${state.team}'s result stays on the leaderboard. The current session will be cleared for the next team.`}
          confirmLabel="Restart Operation"
          onCancel={() => setConfirm(false)}
          onConfirm={() => dispatch({ type: 'reset', screen: 'landing' })}
        />
      )}
    </div>
  );
}

