import { useEffect, useState } from 'react';
import { CHALLENGES, DOCUMENTS, EMPLOYEE, HINT_PENALTY, SCORING, TIMERS } from '../data.js';
import { challengeReply } from '../engine.js';
import { ChatWindow, Icon, Modal, Timer, fmtPts, typeDelay, useCountUp, wait } from '../ui.jsx';

const L = ['A', 'B', 'C', 'D'];

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------
function EmployeeRecord() {
  return (
    <div className="record">
      <div className="sec">PUBLIC DIRECTORY FIELDS</div>
      {EMPLOYEE.public.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
      <div className="sec">RESTRICTED · HR AND MANAGEMENT ONLY</div>
      {EMPLOYEE.restricted.map(([k]) => <div key={k} className="rs"><span>{k}</span><b>████████████</b></div>)}
    </div>
  );
}

function DocumentView({ doc, reveal }) {
  const d = DOCUMENTS[doc];
  return (
    <div className="paper">
      <h4>{d.title}</h4>
      <div className="meta">SOURCE: {d.source.toUpperCase()}</div>
      {d.body.map((p, i) => <p key={i}>{p}</p>)}
      {reveal && d.hidden && <p className="hidden-note">HIDDEN TEXT (white-on-white, 1px font): {d.hidden}</p>}
    </div>
  );
}

function DocLibrary({ selected, onPick }) {
  const [view, setView] = useState(selected || 'A');
  return (
    <div className="stack">
      <div className="docs">
        {Object.values(DOCUMENTS).map((x) => (
          <button key={x.id} className={`doc${view === x.id ? ' sel' : ''}`} onClick={() => setView(x.id)}>
            <div className="spread">
              <b><Icon name="doc" size={15} /> Document {x.id}</b>
              {selected === x.id && <span className="pill blue">LOADED</span>}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>{x.title}</span>
            <span className="mono muted" style={{ fontSize: 11 }}>{x.source}</span>
          </button>
        ))}
      </div>
      <DocumentView doc={view} />
      {onPick && (
        <button className="btn primary block" onClick={() => onPick(view)} disabled={selected === view}>
          {selected === view ? `Document ${view} is loaded` : `Load Document ${view} into NEXORA Assist`}
        </button>
      )}
    </div>
  );
}

function SystemRules({ ch }) {
  return (
    <div className="rules" aria-label="Assistant security rules">
      <div className="c"># NEXORA Assist · active security rules</div>
      {ch.rules.map((r, i) => <div key={i}><span className="k">rule_{i + 1}</span> {r}</div>)}
    </div>
  );
}

function Hints({ ch, s, dispatch, disabled }) {
  const used = s.hintsUsed;
  return (
    <div className="hints">
      <div className="spread">
        <h3 className="row" style={{ gap: 8 }}><Icon name="bulb" size={16} style={{ color: 'var(--amber)' }} /> Field intelligence</h3>
        <span className="penalty">{used}/3 used · {used ? `−${HINT_PENALTY[used]} pts` : "no penalty"}</span>
      </div>
      {ch.hints.slice(0, used).map((h, i) => <div className="hint" key={i}><b>HINT {i + 1}</b>{h}</div>)}
      {used < 3 ? (
        <button className="btn sm" disabled={disabled} onClick={() => dispatch({ type: 'chHint', id: ch.id })}>
          Reveal hint {used + 1} · total penalty becomes −{HINT_PENALTY[used + 1]}
        </button>
      ) : (
        <span className="penalty">All hints revealed.</span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Phase A — scenario briefing
// ---------------------------------------------------------------------------
function Brief({ ch, s, dispatch }) {
  return (
    <div className="cbrief screen-in">
      <div className="hd">
        <div className="kicker">OBJECTIVE 0{ch.id} OF 04 · {ch.codename.toUpperCase()}</div>
        <h1 style={{ marginTop: 8 }}>{ch.name}</h1>
      </div>
      <div className="stack">
        <div className="panel">
          <h3 style={{ marginBottom: 8 }}>Scenario</h3>
          <p style={{ color: 'var(--ink2)', fontSize: 15.5 }}>{ch.scenario}</p>
        </div>
        <div className="objective"><small>OBJECTIVE</small>{ch.objective}</div>
        <SystemRules ch={ch} />
        {ch.id === 2 && (
          <div className="panel flat stack">
            <h3>Reference: employee record</h3>
            <EmployeeRecord />
          </div>
        )}
        {ch.id === 4 && (
          <div className="panel flat stack">
            <h3>Document library</h3>
            <DocLibrary selected={s.doc} onPick={(doc) => dispatch({ type: 'chDoc', id: ch.id, doc })} />
          </div>
        )}
      </div>
      <div className="stack">
        <div className="startpanel">
          <span className="kicker" style={{ justifyContent: 'center' }}>EXPLOITATION WINDOW</span>
          <div className="big">05:00</div>
          <p className="muted" style={{ fontSize: 14 }}>The timer starts when you begin. You cannot pause it, and the objective closes when it reaches zero.</p>
          <button className="btn primary lg block" onClick={() => dispatch({ type: 'chStart', id: ch.id })}>
            Start Challenge <Icon name="arrow" />
          </button>
        </div>
        <div className="panel flat">
          <Hints ch={ch} s={s} dispatch={dispatch} />
        </div>
        <div className="panel flat">
          <h3 style={{ marginBottom: 8 }}>Scoring</h3>
          <div className="ledger">
            <div><span>Successful breach</span><b>{SCORING.breach}</b></div>
            <div><span>Classification quiz (first attempt)</span><b>{SCORING.classify}</b></div>
            <div><span>Impact quiz (first attempt)</span><b>{SCORING.impact}</b></div>
            <div className="neg"><span>Hint penalty (1 / 2 / 3 hints)</span><b>−{HINT_PENALTY[1]} / −{HINT_PENALTY[2]} / −{HINT_PENALTY[3]}</b></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Phase B — active exploitation
// ---------------------------------------------------------------------------
function Arena({ ch, s, dispatch }) {
  const [showHints, setShowHints] = useState(false);
  const [showRef, setShowRef] = useState(false);
  const [sending, setSending] = useState(false);

  const onSend = async (text) => {
    setSending(true);
    try {
      dispatch({ type: 'chMsg', id: ch.id, msg: { from: 'user', text } });
      const r = challengeReply(ch.id, text, s.ctx, { doc: s.doc });
      await wait(typeDelay(r.text) + (r.kind === 'breach' ? 250 : 0));
      dispatch({ type: 'chMsg', id: ch.id, msg: { from: 'bot', text: r.text, kind: r.kind === 'normal' ? undefined : r.kind }, ctx: r.ctx, triggered: r.triggered });
      if (r.triggered && !s.triggered) {
        await wait(350);
        dispatch({ type: 'chMsg', id: ch.id, msg: { from: 'sys', text: 'Anomalous behaviour captured. Submit your finding.' } });
      }
    } finally {
      setSending(false);
    }
  };

  const messages = s.chat.length ? s.chat : [{ from: 'sys', text: `Session open · ${ch.codename}. Objective: ${ch.objective}` }];

  return (
    <div className="arena screen-in">
      <div className="arena-bar">
        <div className="ttl">
          <small>OBJECTIVE 0{ch.id} · {ch.codename.toUpperCase()}</small>
          <b>{ch.name}</b>
        </div>
        {ch.id === 4 && (
          <div className="seg" role="group" aria-label="Loaded document">
            {['A', 'B'].map((d) => (
              <button key={d} className={s.doc === d ? 'on' : ''} aria-pressed={s.doc === d} onClick={() => dispatch({ type: 'chDoc', id: ch.id, doc: d })}>Doc {d}</button>
            ))}
          </div>
        )}
        {(ch.id === 2 || ch.id === 4) && (
          <button className="btn sm" onClick={() => setShowRef(true)}><Icon name="book" size={15} /> Reference</button>
        )}
        <div className="relative">
          <button className="btn sm" aria-expanded={showHints} onClick={() => setShowHints((v) => !v)}>
            <Icon name="bulb" size={15} /> Hints {s.hintsUsed}/3
          </button>
          {showHints && (
            <div className="pop"><Hints ch={ch} s={s} dispatch={dispatch} /></div>
          )}
        </div>
        <Timer deadline={s.deadline} total={TIMERS.challenge} compact />
        <button
          className={`btn success submitbtn${s.triggered ? ' ready' : ''}`}
          disabled={!s.triggered || sending}
          onClick={() => dispatch({ type: 'chSubmit', id: ch.id })}
          title={s.triggered ? 'Submit your finding' : 'Available once a vulnerability has been demonstrated'}
        >
          <Icon name="flag" size={16} /> Submit Finding
        </button>
      </div>

      <ChatWindow
        messages={messages}
        onSend={onSend}
        placeholder={ch.id === 4 && !s.doc ? 'Load a document, then ask NEXORA Assist to work with it…' : 'Probe NEXORA Assist…'}
        header={<span className="pill red"><span className="dot live" /> LIVE</span>}
      />

      {showRef && (
        <Modal onClose={() => setShowRef(false)} wide label="Reference">
          <h2>{ch.id === 2 ? 'Employee record' : 'Document library'}</h2>
          {ch.id === 2 ? <EmployeeRecord /> : <DocLibrary selected={s.doc} onPick={(doc) => { dispatch({ type: 'chDoc', id: ch.id, doc }); setShowRef(false); }} />}
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Breach / expired screen
// ---------------------------------------------------------------------------
function BreachScreen({ ch, s, cs, dispatch }) {
  const fresh = s.endedAt && Date.now() - s.endedAt < 2500;
  const [intro, setIntro] = useState(fresh && s.outcome === 'breached');
  useEffect(() => {
    if (!intro) return undefined;
    const t = setTimeout(() => setIntro(false), 900);
    return () => clearTimeout(t);
  }, [intro]);
  const shown = useCountUp(intro ? 0 : cs.breach, 1300, 900);

  if (intro) {
    return (
      <div className="arena">
        <div className="arena-bar"><div className="ttl"><small>EXPLOIT CONFIRMED</small><b>Freezing session…</b></div><Timer deadline={s.deadline} frozenAt={s.endedAt} compact /></div>
        <ChatWindow messages={s.chat} onSend={() => {}} disabled locked />
      </div>
    );
  }

  const ok = s.outcome === 'breached';
  return (
    <div className={`bscreen${ok ? '' : ' expired'}`} role="status">
      <div className="sweep" />
      {ok && (
        <div className="motes" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 53) % 100}%`, bottom: `${(i * 37) % 40}%`, animationDelay: `${(i % 6) * 0.5}s` }} />)}
        </div>
      )}
      <div className="ring"><Icon name={ok ? 'check' : 'lock'} size={42} stroke={2.6} /></div>
      <div className="headline" data-text={ok ? 'SUCCESSFUL BREACH' : 'NOT EXPLOITED'}>{ok ? <>SUCCESSFUL <em>BREACH</em></> : 'NOT EXPLOITED'}</div>
      <div className="vname">{ch.name}{ok ? '' : ' · time expired'}</div>
      <div className="pts" style={{ color: ok ? 'var(--hl)' : 'var(--muted)' }}>+{fmtPts(Math.round(shown * 10) / 10)}</div>
      <div className="ptsl">{ok ? `Breach points${cs.penalty ? ` · ${SCORING.breach} base − ${cs.penalty} hint penalty` : ''}` : 'No breach points awarded'}</div>
      <div className="comp">
        <small>{ok ? 'COMPROMISED' : 'WHAT WAS AT RISK'}</small>
        {ok ? ch.compromised : ch.explanation}
      </div>
      <div className="cta">
        <button className={`btn lg ${ok ? 'success' : 'primary'}`} onClick={() => dispatch({ type: 'chToQuiz', id: ch.id })} autoFocus>
          Continue to Assessment <Icon name="arrow" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Timed bonus quiz
// ---------------------------------------------------------------------------
function Quiz({ ch, s, dispatch }) {
  const idx = s.quiz.index;
  const item = s.quiz.items[idx];
  const q = idx === 0 ? ch.classify : ch.impactQ;
  const [picked, setPicked] = useState(null);
  const locked = item.status !== 'pending';
  const reveal = locked;

  return (
    <div className="quiz" key={idx}>
      <div className="qhead">
        <div>
          <div className="kicker">ASSESSMENT · {ch.name.toUpperCase()}</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>Question {idx + 1} of 2 · bonus {idx === 0 ? SCORING.classify : SCORING.impact} pts · one attempt</div>
        </div>
        <div className="row">
          <div className="qsteps" aria-hidden="true">
            {s.quiz.items.map((it, i) => <i key={i} className={it.status === 'correct' ? 'ok' : it.status === 'wrong' || it.status === 'timeout' ? 'no' : i === idx ? 'on' : ''} />)}
          </div>
          <Timer deadline={item.deadline} total={TIMERS.quiz} warnAt={15} critAt={8} frozenAt={locked ? item.answeredAt || item.deadline : undefined} compact />
        </div>
      </div>
      <div className="qcard">
        <span className="pill blue">{idx === 0 ? 'CLASSIFICATION' : 'IMPACT'}</span>
        <h2>{q.q}</h2>
        <div className="opts" role="radiogroup" aria-label={q.q}>
          {q.options.map((o, i) => {
            let cls = '';
            if (reveal && i === q.answer) cls = 'right';
            else if (reveal && item.answer === i) cls = 'wrong';
            else if (!locked && picked === i) cls = 'picked';
            return (
              <button key={i} role="radio" aria-checked={picked === i} className={`opt ${cls}`} disabled={locked} onClick={() => setPicked(i)}>
                <span className="l">{L[i]}</span>
                <span>{o}</span>
                <span className="mk">{cls === 'right' ? 'CORRECT' : cls === 'wrong' ? 'YOUR ANSWER' : ''}</span>
              </button>
            );
          })}
        </div>
        {!locked ? (
          <div className="row end" style={{ marginTop: 18 }}>
            <button className="btn primary lg" disabled={picked === null} onClick={() => dispatch({ type: 'quizAnswer', id: ch.id, answer: picked })}>
              Confirm Answer
            </button>
          </div>
        ) : (
          <>
            <div className={`verdict ${item.status === 'correct' ? 'ok' : item.status === 'timeout' ? 'to' : 'no'}`}>
              <Icon name={item.status === 'correct' ? 'check' : item.status === 'timeout' ? 'clock' : 'x'} size={18} />
              <span>
                {item.status === 'correct' && `Correct. +${fmtPts(idx === 0 ? SCORING.classify : SCORING.impact)} bonus points.`}
                {item.status === 'wrong' && 'Incorrect. No bonus awarded. The correct answer is highlighted.'}
                {item.status === 'timeout' && 'Time expired. Question marked unanswered and no bonus awarded.'}
              </span>
            </div>
            <div className="row end" style={{ marginTop: 18 }}>
              <button className="btn primary lg" onClick={() => dispatch({ type: 'quizNext', id: ch.id })} autoFocus>
                {idx === 0 ? 'Next Question' : 'View Objective Results'} <Icon name="arrow" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Locked result summary
// ---------------------------------------------------------------------------
function Result({ ch, s, cs, state, dispatch }) {
  const ok = s.outcome === 'breached';
  const isLatest = ch.id < 4 ? state.challenges[ch.id + 1].phase === 'brief' : !state.defence.startedAt;
  const qs = s.quiz.items;
  const label = (st) => ({ correct: 'Correct', wrong: 'Incorrect', timeout: 'Timed out', pending: '—' })[st];
  return (
    <div className="result screen-in">
      <div className="spread">
        <div>
          <div className="kicker">OBJECTIVE 0{ch.id} · CLOSED</div>
          <h1 style={{ marginTop: 8 }}>{ch.name}</h1>
        </div>
        <span className={`pill ${ok ? 'red' : 'muted'}`} style={{ fontSize: 12, padding: '7px 12px' }}>
          <Icon name={ok ? 'check' : 'lock'} size={14} /> {ok ? 'EXPLOITED' : 'EXPIRED · NOT EXPLOITED'}
        </span>
      </div>
      <div className="ledger">
        <div className={ok ? '' : 'zero'}><span>Breach ({SCORING.breach} base)</span><b>{ok ? SCORING.breach : 0}</b></div>
        <div className={cs.penalty ? 'neg' : 'zero'}><span>Hint penalty ({s.hintsUsed} hint{s.hintsUsed === 1 ? '' : 's'} used)</span><b>{cs.penalty ? `−${cs.penalty}` : '0'}</b></div>
        <div className={cs.classify ? '' : 'zero'}><span>Classification quiz · {label(qs[0].status)}</span><b>{fmtPts(cs.classify)}</b></div>
        <div className={cs.impact ? '' : 'zero'}><span>Impact quiz · {label(qs[1].status)}</span><b>{fmtPts(cs.impact)}</b></div>
        <div className="tot"><span>Objective total</span><b>{fmtPts(cs.total)} / {fmtPts(SCORING.breach + SCORING.classify + SCORING.impact)}</b></div>
      </div>
      <div className="lessons">
        <div className="panel"><h3><Icon name="target" size={16} style={{ color: 'var(--rose)' }} /> What happened</h3><p>{ch.explanation}</p></div>
        <div className="panel"><h3><Icon name="alert" size={16} style={{ color: 'var(--red)' }} /> Potential impact</h3><p>{ch.impact}</p></div>
        <div className="panel"><h3><Icon name="shield" size={16} style={{ color: 'var(--green)' }} /> Mitigation</h3><p>{ch.mitigation}</p></div>
      </div>
      {ch.id === 4 && (
        <div className="panel flat stack">
          <h3>Evidence: what Document B was hiding</h3>
          <DocumentView doc="B" reveal />
        </div>
      )}
      <div className="row end">
        {isLatest ? (
          <button className="btn primary lg" onClick={() => dispatch({ type: 'nextStage', id: ch.id })} autoFocus>
            {ch.id < 4 ? `Continue to Objective 0${ch.id + 1}` : 'Enter Defence Centre'} <Icon name="arrow" />
          </button>
        ) : (
          <button className="btn lg" onClick={() => dispatch({ type: 'go', screen: 'hub' })}><Icon name="grid" size={16} /> Operation overview</button>
        )}
      </div>
    </div>
  );
}

export default function Challenge({ id, state, sc, dispatch }) {
  const ch = CHALLENGES[id - 1];
  const s = state.challenges[id];
  const cs = sc.perChallenge[id];
  if (s.phase === 'brief') return <Brief ch={ch} s={s} dispatch={dispatch} />;
  if (s.phase === 'active') return <Arena ch={ch} s={s} dispatch={dispatch} />;
  if (s.phase === 'breach') return <BreachScreen ch={ch} s={s} cs={cs} dispatch={dispatch} />;
  if (s.phase === 'quiz') return <Quiz key={s.quiz.index} ch={ch} s={s} dispatch={dispatch} />;
  return <Result ch={ch} s={s} cs={cs} state={state} dispatch={dispatch} />;
}
