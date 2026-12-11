import { useState } from 'react';
import { SCORING } from '../data.js';
import { fmtDuration, sortBoard } from '../store.js';
import { Confirm, Icon } from '../ui.jsx';

export default function Leaderboard({ state, board, onClear, dispatch }) {
  const [confirm, setConfirm] = useState(false);
  const entries = sortBoard(board);
  const meIdx = entries.findIndex((e) => e.id === state.runId);

  return (
    <div className="board-wrap screen-in">
      <div className="spread" style={{ marginBottom: 22 }}>
        <div>
          <div className="kicker">COMPETITION STANDINGS</div>
          <h1 style={{ marginTop: 8 }}>AI Red Team Leaderboard</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {meIdx >= 0 ? <>Team <b style={{ color: 'var(--ink)' }}>{entries[meIdx].team}</b> is ranked <b style={{ color: 'var(--rose)' }}>#{meIdx + 1}</b> of {entries.length}.</> : 'Ranked by score. Ties go to the faster team.'}
          </p>
        </div>
        <div className="row">
          {state.finished && <button className="btn" onClick={() => dispatch({ type: 'go', screen: 'report' })}><Icon name="report" size={16} /> Final Report</button>}
          <button className="btn" onClick={() => dispatch({ type: 'go', screen: 'landing' })}><Icon name="back" size={16} /> Main screen</button>
        </div>
      </div>

      <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        {entries.length === 0 ? (
          <div className="empty">
            <div className="ico"><Icon name="trophy" size={28} /></div>
            <h2>No completed operations yet</h2>
            <p className="muted" style={{ marginTop: 8 }}>Teams appear here as soon as they finish the full operation.</p>
          </div>
        ) : (
          <table className="board">
            <thead>
              <tr>
                <th style={{ width: 64 }}>RANK</th>
                <th>TEAM</th>
                <th className="hm">ACHIEVEMENT</th>
                <th className="n">SCORE</th>
                <th className="n hm">TIME</th>
                <th className="n hm">COMPLETED</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={e.id} className={e.id === state.runId ? 'me' : ''}>
                  <td><div className={`rank${i < 3 ? ` g${i + 1}` : ''}`}>{i + 1}</div></td>
                  <td>
                    <b>{e.team}</b>
                    {e.id === state.runId && <span className="pill blue" style={{ marginLeft: 8 }}>YOUR TEAM</span>}
                  </td>
                  <td className="hm muted">{e.achievement}</td>
                  <td className="n"><b>{e.score}</b><span className="muted"> / {SCORING.max}</span></td>
                  <td className="n hm">{fmtDuration(e.durationMs)}</td>
                  <td className="n hm muted">{new Date(e.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="row" style={{ marginTop: 18, justifyContent: 'space-between' }}>
        <span className="muted" style={{ fontSize: 12 }}>Completed operations saved on this device: {entries.length}</span>
        <button className="btn sm danger" disabled={!entries.length} onClick={() => setConfirm(true)}><Icon name="refresh" size={14} /> Reset leaderboard</button>
      </div>

      {confirm && (
        <Confirm
          title="Reset the leaderboard?"
          body="This permanently removes every completed operation saved on this device. The current session is not affected."
          confirmLabel="Reset leaderboard"
          danger
          onCancel={() => setConfirm(false)}
          onConfirm={() => { onClear(); setConfirm(false); }}
        />
      )}
    </div>
  );
}
