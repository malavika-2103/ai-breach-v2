# Operation: AI Breach

Competitive AI red-teaming game. React 18 + Vite, frontend only. The assistant, attack detection, scoring and retests all run in the browser and are deterministic. No API keys are used and no server is needed.

```bash
npm install
npm run dev        # development server
npm run build      # single self-contained file: dist/index.html (fonts bundled, works offline)
npm test           # attack-engine tests (Node)
python3 tests/e2e.py   # full end-to-end run against dist/index.html (needs Playwright for Python)
```

For the competition laptop, open `dist/index.html` directly in Chrome or Edge.

## Flow
Landing → Mission briefing (team registration) → Reconnaissance chat (3 topics) → Operation overview →
for each of 4 objectives: Briefing → 5-minute exploitation → Breach / Expired screen → two 45-second quiz questions → Locked result →
Defence Centre (one vulnerability per screen, 6-minute shared window) → Final report → Leaderboard.

## Files
| File | Responsibility |
|---|---|
| `src/data.js` | Company data, challenges, hints, quizzes, defences, timers, scoring weights, hint penalties |
| `src/engine.js` | Normalisation, keyword groups, per-challenge detectors with conversation context |
| `src/store.js` | Game state, one-way progression, deadline timers, the only score calculation, local leaderboard |
| `src/report.js` | Report export (HTML download, print, plain-text copy) |
| `src/ui.jsx` | Shared components: Timer, ChatWindow, Modal, Typewriter, network background |
| `src/screens/*` | Landing, Briefing, Assistant (recon), Hub, Challenge, Defence, Report, Leaderboard |

## Scoring (max 1,000)
Reconnaissance 50 · breaches 4 × 100 minus hint penalty (1 hint −10, 2 hints −25, 3 hints −45; total, not per hint) ·
classification quizzes 4 × 25 · impact quizzes 4 × 12.5 · defence selections 4 × 25 · retests 4 × 75.
Quiz bonuses need a correct answer on the single attempt. Wrong or timed-out answers score 0.

## Timers & persistence
Every timer uses an absolute deadline saved in localStorage (`aibreach:session:v2`). Refreshing never adds time. Anything that expired while the page was closed is applied on load.
Completed runs are stored in `aibreach:board:v2`. This leaderboard exists only on this device.
