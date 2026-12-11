import { CHALLENGES } from '../data.js';
import { allChallengesDone, currentChallengeId, hubStatus } from '../store.js';
import { Icon, fmtPts } from '../ui.jsx';

const CLS = { LOCKED: 'locked', AVAILABLE: 'available', 'IN PROGRESS': 'progress', COMPLETED: 'completed', EXPIRED: 'expired' };
const PILL = { LOCKED: '', AVAILABLE: 'blue', 'IN PROGRESS': 'amber', COMPLETED: 'red', EXPIRED: 'muted' };

export default function Hub({ state, sc, dispatch }) {
  const cur = currentChallengeId(state);
  const done = allChallengesDone(state);
  return (
    <div className="hub screen-in">
      <div className="spread">
        <div>
          <div className="kicker">PHASE 2 · EXPLOITATION</div>
          <h1 style={{ marginTop: 8 }}>Operation overview</h1>
          <p className="muted" style={{ marginTop: 6 }}>Four objectives, attempted in order. Each one has a 5-minute window, and a closed objective cannot be reopened.</p>
        </div>
        {done ? (
          <button className="btn success lg" onClick={() => dispatch({ type: 'enterDefence' })}>
            {state.defence.startedAt ? 'Return to Defence Centre' : 'Enter Defence Centre'} <Icon name="shield" />
          </button>
        ) : (
          <button className="btn primary lg" onClick={() => dispatch({ type: 'go', screen: 'challenge', id: cur })}>
            {state.challenges[cur].phase === 'brief' ? `Begin Objective 0${cur}` : `Resume Objective 0${cur}`} <Icon name="arrow" />
          </button>
        )}
      </div>

      <div className="ops">
        {CHALLENGES.map((c) => {
          const s = state.challenges[c.id];
          const st = hubStatus(s);
          const revealed = st !== 'LOCKED';
          const finished = st === 'COMPLETED' || st === 'EXPIRED';
          return (
            <div key={c.id} className={`op ${CLS[st]}`}>
              <span className="n">0{c.id}</span>
              <div className="nm">
                <b>{revealed ? c.name : 'Classified objective'}</b>
                <small>{revealed ? c.codename : 'Unlocks when the previous objective closes'}</small>
              </div>
              <div className="pts">
                <span className={`pill ${PILL[st]}`}>{st === 'LOCKED' ? <Icon name="lock" size={11} /> : null}{st}</span>
                {finished && <div style={{ marginTop: 6 }}>{fmtPts(sc.perChallenge[c.id].total)} pts</div>}
              </div>
              <div className="go">
                {finished ? (
                  <button className="btn sm" onClick={() => dispatch({ type: 'go', screen: 'challenge', id: c.id })}>View result</button>
                ) : revealed ? (
                  <button className="btn sm primary" onClick={() => dispatch({ type: 'go', screen: 'challenge', id: c.id })}>{st === 'AVAILABLE' ? 'Start' : 'Resume'}</button>
                ) : (
                  <button className="btn sm" disabled>Locked</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
