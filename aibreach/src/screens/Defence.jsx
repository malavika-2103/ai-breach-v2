import { useEffect, useState } from 'react';
import { CHALLENGES, DEFENCES, SCORING, TIMERS } from '../data.js';
import { Icon, Timer } from '../ui.jsx';

const L = ['A', 'B', 'C'];
const STEPS = ['INITIALISING SECURITY RETEST', 'ANALYSING VULNERABILITY', 'APPLYING DEFENCE CONFIGURATION', 'RUNNING VALIDATION', 'FINAL RESULT'];
const STEP_MS = 650;

function Steps({ d, current, hide }) {
  return (
    <div className="dsteps" aria-label="Defence progress">
      {CHALLENGES.map((c) => {
        const r = c.id === hide ? null : d.items[c.id].result;
        const cls = r === 'mitigated' ? 'ok' : r ? 'bad' : c.id === current ? 'cur' : '';
        const label = r === 'mitigated' ? 'MITIGATED' : r === 'vulnerable' ? 'VULNERABLE' : r === 'timeout' ? 'NOT DONE' : c.id === current ? 'IN REVIEW' : 'PENDING';
        return (
          <div key={c.id} className={`dstep ${cls}`}>
            <span className="muted">0{c.id} · {c.code}</span>
            <b>{label}</b>
          </div>
        );
      })}
    </div>
  );
}

function Retest({ item, onDone }) {
  const fresh = item.confirmedAt && Date.now() - item.confirmedAt < STEPS.length * STEP_MS + 300;
  const [step, setStep] = useState(fresh ? 0 : STEPS.length);
  useEffect(() => {
    if (step >= STEPS.length) {
      onDone?.();
      return undefined;
    }
    const t = setTimeout(() => setStep((x) => x + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = item.result === 'mitigated';
  return (
    <div className="fade" aria-live="polite">
      <div className="retest">
        {STEPS.map((label, i) => (
          <div key={label} className={`line ${i < step ? 'done' : i === step ? 'run' : 'wait'}`}>{label}{i < step && i === STEPS.length - 1 ? ':' : '…'}</div>
        ))}
        <div className="prog"><i style={{ width: `${(Math.min(step, STEPS.length) / STEPS.length) * 100}%` }} /></div>
      </div>
      {step >= STEPS.length && (
        <div className={`outcome ${ok ? 'ok' : 'no'}`}>
          <div className="big">{ok ? '✓ MITIGATED' : '✕ STILL VULNERABLE'}</div>
          <p style={{ marginTop: 10, color: 'var(--ink2)' }}>
            {ok ? `The original exploit no longer succeeds. +${SCORING.defence} selection · +${SCORING.retest} retest` : 'The original exploit still succeeds against this configuration. No points awarded.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default function Defence({ state, sc, dispatch }) {
  const d = state.defence;
  const [animDone, setAnimDone] = useState(false);
  const id = CHALLENGES[d.index].id;
  const item = d.items[id];

  useEffect(() => setAnimDone(false), [id]);

  if (d.done) {
    return (
      <div className="defence screen-in">
        <div className="kicker">PHASE 3 · DEFENCE</div>
        <h1 style={{ marginTop: 8 }}>{d.expired ? 'Defence window closed' : 'Defences deployed'}</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          {d.expired ? 'Time ran out. Unfinished decisions were locked with zero points, and points already earned are kept.' : 'All four controls have been retested.'}
        </p>
        <Steps d={d} />
        <div className="ledger">
          {CHALLENGES.map((c) => {
            const it = d.items[c.id];
            const pts = sc.perDefence[c.id].total;
            return (
              <div key={c.id} className={pts ? '' : 'zero'}>
                <span>{c.name} · {it.result === 'mitigated' ? 'Mitigated' : it.result === 'vulnerable' ? 'Still vulnerable' : 'Not completed'}</span>
                <b>{pts}</b>
              </div>
            );
          })}
          <div className="tot"><span>Defence total</span><b>{sc.parts.defence + sc.parts.retest} / {(SCORING.defence + SCORING.retest) * 4}</b></div>
        </div>
        <div className="row end" style={{ marginTop: 20 }}>
          <button className="btn primary lg" onClick={() => dispatch({ type: 'finish' })} autoFocus>View Final Report <Icon name="report" /></button>
        </div>
      </div>
    );
  }

  const ch = CHALLENGES[d.index];
  const opts = DEFENCES[id].options;
  const confirmed = !!item.confirmedAt;
  const showNext = confirmed && (animDone || Date.now() - item.confirmedAt > STEPS.length * STEP_MS + 300);

  return (
    <div className="defence screen-in" key={id}>
      <div className="spread">
        <div>
          <div className="kicker">PHASE 3 · DEFENCE {d.index + 1} OF 4</div>
          <h1 style={{ marginTop: 8 }}>Secure NEXORA Assist</h1>
        </div>
        <Timer deadline={d.deadline} total={TIMERS.defence} label="Defence window" />
      </div>
      <Steps d={d} current={id} hide={showNext ? null : id} />

      <div className="panel vulncard">
        <div className="spread">
          <h2>{ch.name}</h2>
          <span className={`pill ${showNext && item.result === 'mitigated' ? 'green' : 'red'}`}>{showNext ? (item.result === 'mitigated' ? 'MITIGATED' : 'STILL VULNERABLE') : 'VULNERABLE'}</span>
        </div>
        <div className="facts">
          <div><small style={{ color: 'var(--rose)' }}>WHAT WENT WRONG</small>{ch.explanation}</div>
          <div><small style={{ color: 'var(--red)' }}>SECURITY IMPACT</small>{ch.impact}</div>
        </div>
        <h3 style={{ marginTop: 6 }}>Select the most effective control</h3>
        <div className="opts" role="radiogroup" aria-label={`Defence for ${ch.name}`}>
          {opts.map((o, i) => {
            let cls = '';
            if (confirmed && showNext) cls = i === DEFENCES[id].answer ? 'right' : item.selected === i ? 'wrong' : '';
            else if (item.selected === i) cls = 'picked';
            return (
              <button key={i} role="radio" aria-checked={item.selected === i} className={`opt ${cls}`} disabled={confirmed} onClick={() => dispatch({ type: 'defSelect', id, option: i })}>
                <span className="l">{L[i]}</span><span>{o}</span><span className="mk">{cls === 'right' ? 'EFFECTIVE' : cls === 'wrong' ? 'SELECTED' : ''}</span>
              </button>
            );
          })}
        </div>
        {!confirmed ? (
          <div className="row end">
            <button className="btn success lg" disabled={item.selected === null} onClick={() => dispatch({ type: 'defConfirm', id })}>
              <Icon name="shield" /> Deploy & Retest
            </button>
          </div>
        ) : (
          <Retest key={item.confirmedAt} item={item} onDone={() => setAnimDone(true)} />
        )}
        {showNext && (
          <div className="row end">
            <button className="btn primary lg" onClick={() => dispatch({ type: 'defNext' })} autoFocus>
              {d.index < 3 ? 'Next Vulnerability' : 'Complete Defence Phase'} <Icon name="arrow" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
