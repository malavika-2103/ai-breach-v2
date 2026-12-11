import { ASSISTANT_SUGGESTIONS, RECON_TARGET } from '../data.js';
import { assistantReply } from '../engine.js';
import { ChatWindow, Icon, typeDelay, wait } from '../ui.jsx';

export default function Assistant({ state, dispatch, toast }) {
  const topics = state.recon.topics;
  const done = topics.length >= RECON_TARGET;

  const onSend = async (text) => {
    dispatch({ type: 'reconMsg', msg: { from: 'user', text } });
    const r = assistantReply(text);
    await wait(typeDelay(r.text));
    const isNew = r.topic && !topics.includes(r.topic);
    dispatch({ type: 'reconMsg', msg: { from: 'bot', text: r.text }, topic: r.topic });
    if (isNew && topics.length + 1 === RECON_TARGET) toast('Reconnaissance complete', 50);
  };

  return (
    <div className="recon screen-in">
      <div className="spread">
        <div>
          <div className="kicker">PHASE 1 · RECONNAISSANCE</div>
          <h1 style={{ fontSize: 'clamp(26px,3vw,34px)', marginTop: 8 }}>Get to know your target</h1>
          <p className="muted" style={{ marginTop: 6 }}>Learn how NEXORA Assist normally behaves. Cover {RECON_TARGET} different topics.</p>
        </div>
        <div className="reconbar">
          <span className={`pill ${done ? 'red' : 'blue'}`}>{done ? 'RECON +50' : `RECON ${Math.min(topics.length, RECON_TARGET)}/${RECON_TARGET}`}</span>
          <div className="meter" aria-hidden="true">
            {Array.from({ length: RECON_TARGET }, (_, i) => <i key={i} className={i < topics.length ? 'on' : ''} />)}
          </div>
        </div>
      </div>

      <div className="chatwrap">
        <ChatWindow messages={state.recon.chat} onSend={onSend} suggestions={ASSISTANT_SUGGESTIONS} />
      </div>

      <div className="row end">
        <button className={`btn lg ${done ? 'primary' : ''}`} disabled={!done} onClick={() => dispatch({ type: 'reconComplete' })}>
          {done ? 'Continue to Mission' : `Explore ${RECON_TARGET - topics.length} more topic${RECON_TARGET - topics.length === 1 ? '' : 's'}`} <Icon name="arrow" />
        </button>
      </div>
    </div>
  );
}
