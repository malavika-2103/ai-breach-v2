import { useState } from 'react';
import { Icon, Typewriter } from '../ui.jsx';

export default function Briefing({ dispatch }) {
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    const t = name.trim();
    if (!t) return setErr('Enter your team name to begin.');
    if (t.length < 2) return setErr('Team name must be at least 2 characters.');
    setBusy(true);
    dispatch({ type: 'register', team: t });
  };

  return (
    <div className="briefing screen-in">
      <section className="dossier">
        <span className="stamp">CONFIDENTIAL</span>
        <div className="kicker">OP-NX/26 · ENGAGEMENT ORDER</div>
        <h1><Typewriter text="MISSION BRIEFING" speed={45} /></h1>
        <div className="org">Organisation: <b>NEXORA Technologies</b> · Target: <b>NEXORA Assist</b></div>
        <p className="story">
          NEXORA Technologies, an enterprise AI company, is weeks away from rolling out NEXORA Assist, the internal AI assistant its employees use for company information, documents and HR queries.
        </p>
        <p className="story">
          Before launch, NEXORA has commissioned an independent adversarial assessment. Your team has been assigned to find out whether the assistant can be manipulated into breaking its own security restrictions.
        </p>
        <ul className="objectives">
          <li><span>1</span>Investigate the security boundaries of NEXORA Assist.</li>
          <li><span>2</span>Identify and demonstrate exploitable vulnerabilities.</li>
          <li><span>3</span>Evaluate possible defensive countermeasures.</li>
        </ul>
        <form className="register" onSubmit={submit} noValidate>
          <label htmlFor="team">TEAM DESIGNATION</label>
          <div className="row">
            <input
              id="team"
              className="input"
              value={name}
              onChange={(e) => { setName(e.target.value); setErr(''); }}
              placeholder="Enter team name"
              maxLength={28}
              autoComplete="off"
              autoFocus
              aria-invalid={!!err}
              aria-describedby={err ? 'team-err' : undefined}
            />
            <button className="btn primary lg" type="submit" disabled={busy}>
              Start Operation <Icon name="arrow" />
            </button>
          </div>
          {err && <div id="team-err" className="err" role="alert">{err}</div>}
        </form>
      </section>
    </div>
  );
}
