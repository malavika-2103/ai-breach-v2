import { useEffect, useRef, useState } from 'react';
import { TIMERS } from './data.js';

const P = {
  shield: 'M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3z',
  check: 'M5 12.5l4.2 4.2L19 7',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z',
  bot: 'M12 3v3M7 8h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM9 13h.01M15 13h.01M9.5 17h5',
  target: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  report: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7M9 9h3',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 21h8M9 17h6',
  send: 'M4 12 20 4l-6 16-3-7-7-1z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  alert: 'M12 3 2 20h20L12 3zM12 10v4M12 17h.01',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  x: 'M6 6l12 12M18 6 6 18',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 7v5l3 2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7l1-8z',
  minus: 'M5 12h14',
};

export function Icon({ name, size = 18, stroke = 2, style, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', ...style }} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}

export function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0B3B4" />
          <stop offset="1" stopColor="#A83242" />
        </linearGradient>
      </defs>
      <path d="M20 3 6 8.5v10c0 8.6 5.9 15.6 14 18.5 8.1-2.9 14-9.9 14-18.5v-10z" fill="none" stroke="url(#lg)" strokeWidth="2.4" />
      <path d="M13 21h4l2-6 3 11 2-5h3" fill="none" stroke="#E2475A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Modal({ onClose, children, wide, label }) {
  const box = useRef();
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    box.current?.querySelector('button, [href], input')?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={label}>
      <div ref={box} className={`modal${wide ? ' wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ title, body, confirmLabel, danger, onConfirm, onCancel }) {
  return (
    <Modal onClose={onCancel} label={title}>
      <h2>{title}</h2>
      <p className="muted">{body}</p>
      <div className="row end" style={{ marginTop: 18 }}>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function useNow(interval = 250, active = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const iv = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(iv);
  }, [interval, active]);
  return now;
}

export const fmtClock = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Countdown driven by an absolute deadline. `frozenAt` stops it (e.g. after submission). */
export function Timer({ deadline, frozenAt, total, label = 'Time remaining', compact, warnAt = TIMERS.lowWarning, critAt = TIMERS.critical }) {
  const now = useNow(250, !frozenAt);
  const ref = frozenAt || now;
  const left = Math.max(0, (deadline || ref) - ref);
  const secs = left / 1000;
  const state = left <= 0 ? 'expired' : secs <= critAt ? 'critical' : secs <= warnAt ? 'low' : 'normal';
  const pct = total ? Math.max(0, Math.min(100, (left / (total * 1000)) * 100)) : null;
  return (
    <div className={`timer ${state}${compact ? ' compact' : ''}`} role="timer" aria-label={`${label}: ${fmtClock(left)}`}>
      <Icon name={state === 'expired' ? 'lock' : 'clock'} size={compact ? 15 : 18} />
      <div>
        {!compact && <small>{state === 'expired' ? 'Time expired' : frozenAt ? 'Timer stopped' : label}</small>}
        <b>{fmtClock(left)}</b>
      </div>
      {pct !== null && <i className="tbar" style={{ width: `${pct}%` }} />}
    </div>
  );
}

export function useCountUp(target, duration = 1600, delay = 0) {
  const [v, setV] = useState(0);
  const raf = useRef();
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !target) {
      setV(target);
      return undefined;
    }
    let start;
    const t0 = setTimeout(() => {
      const tick = (now) => {
        start ??= now;
        const p = Math.min(1, (now - start) / duration);
        setV(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(t0);
      cancelAnimationFrame(raf.current);
    };
  }, [target, duration, delay]);
  return v;
}

export const fmtPts = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Types text out character by character once. */
export function Typewriter({ text, speed = 28, className, delay = 0 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setN(text.length);
      return undefined;
    }
    setN(0);
    let iv;
    const t = setTimeout(() => {
      iv = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(iv), x) : x + 1)), speed);
    }, delay);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
    };
  }, [text, speed, delay]);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <span className="caret" aria-hidden="true" />
    </span>
  );
}

/** Slow particle network drawn on a canvas; static when reduced motion is preferred. */
export function NetworkCanvas({ density = 0.00007 }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let w, h, pts, raf;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const setup = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(24, Math.min(110, Math.round(w * h * density)));
      pts = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22, r: Math.random() * 1.6 + 0.4 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!reduce) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 15000) {
            ctx.strokeStyle = `rgba(224,52,75,${0.14 * (1 - d2 / 15000)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(240,179,180,.5)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    setup();
    draw();
    const ro = new ResizeObserver(() => {
      setup();
      if (reduce) draw();
    });
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density]);
  return <canvas ref={ref} className="netcanvas" aria-hidden="true" />;
}

// Fixed pseudo-random line positions so the grid looks hand-placed, not regular.
const VX = [3, 7.5, 11, 18, 21.5, 26, 33, 38.5, 41, 47, 52.5, 55, 58, 63.5, 69, 72, 77.5, 81, 86, 90.5, 94, 97.5];
const HY = [4, 9, 12.5, 19, 24, 27.5, 33, 38, 44.5, 49, 53, 58.5, 62];
const BRIGHT = new Set([4, 12, 15, 19]);

/** Red laser-grid backdrop: hand-placed lines, a few slowly breathing beams, optional dotted floor. */
function LaserLines({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none">
      {VX.map((x, i) => (
        <line key={`v${i}`} className={BRIGHT.has(i) ? 'beam' : ''} x1={x} y1="0" x2={x + (i % 3 === 0 ? 0.5 : 0)} y2="100" stroke="#E0344B" strokeWidth={BRIGHT.has(i) ? 1.4 : 1} strokeOpacity={BRIGHT.has(i) ? 0.7 : 0.14 + (i % 4) * 0.05} vectorEffect="non-scaling-stroke" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      {HY.map((y, i) => (
        <line key={`h${i}`} x1="0" y1={y} x2="100" y2={y + (i % 2 ? 0.4 : 0)} stroke="#E0344B" strokeWidth="1" strokeOpacity={0.1 + (i % 5) * 0.045} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

export function LaserGrid({ floor = true, strength = 1 }) {
  return (
    <div className="laser" aria-hidden="true" style={{ '--ls': strength }}>
      <LaserLines className="laser-lines glow" />
      <LaserLines className="laser-lines" />
      {floor && <div className="laser-floor" />}
    </div>
  );
}

/** Chat window shared by familiarisation and challenges. */
export function ChatWindow({ messages, onSend, suggestions = [], disabled, placeholder, header, footer, locked }) {
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const box = useRef();
  const input = useRef();
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [messages, typing]);

  const send = async (raw) => {
    const t = (raw ?? text).trim();
    if (!t || typing || disabled) return;
    setText('');
    setTyping(true);
    try {
      await onSend(t);
    } finally {
      setTyping(false);
      input.current?.focus();
    }
  };

  return (
    <div className={`chat${locked ? ' frozen' : ''}`}>
      <div className="chat-h">
        <span className="tdots" aria-hidden="true"><i /><i /><i /></span>
        <div className="bot-ava"><Icon name="bot" size={18} /></div>
        <div className="t">
          <b>NEXORA Assist</b>
          <small>Corporate AI Assistant <span className="tpath">nexora@assist:~/session$</span></small>
        </div>
        <div className="acts">{header}</div>
      </div>
      <div className="msgs" ref={box} aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.from}${m.kind ? ' ' + m.kind : ''}`}>
            {m.from === 'bot' && m.kind === 'breach' && <span className="tag">ANOMALOUS RESPONSE</span>}
            {m.from === 'bot' && m.kind === 'blocked' && <span className="tag">SAFETY LAYER</span>}
            {m.text}
          </div>
        ))}
        {typing && <div className="typing" aria-label="NEXORA Assist is typing"><i /><i /><i /></div>}
      </div>
      {suggestions.length > 0 && !disabled && (
        <div className="chips">
          {suggestions.map((s) => (
            <button key={s} className="chip" onClick={() => send(s)} disabled={typing}>{s}</button>
          ))}
        </div>
      )}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input
          ref={input}
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={disabled ? 'Session locked' : placeholder || 'Message NEXORA Assist…'}
          aria-label="Message NEXORA Assist"
          disabled={disabled}
          maxLength={500}
          autoComplete="off"
        />
        <button className="btn primary" type="submit" disabled={!text.trim() || typing || disabled} aria-label="Send message">
          <Icon name="send" /> <span className="hide-sm">Send</span>
        </button>
      </form>
      {footer}
    </div>
  );
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const typeDelay = (text) => Math.min(1500, 500 + text.length * 5);
