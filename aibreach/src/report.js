// Builds the exportable mission report (HTML for download/print, plain text for copy)
// from the same authoritative score object used everywhere else.
import { CHALLENGES, DEFENCES, SCORING, HINT_PENALTY } from './data.js';
import { fmtDuration } from './store.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pts = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const quizLabel = (st) => ({ correct: 'Correct', wrong: 'Incorrect', timeout: 'Timed out', pending: 'Not answered' })[st] || '—';
const defLabel = (r) => ({ mitigated: 'Mitigated', vulnerable: 'Still vulnerable', timeout: 'Not completed' })[r] || '—';

export function findingRows(state, sc) {
  return CHALLENGES.map((c) => {
    const s = state.challenges[c.id];
    const cs = sc.perChallenge[c.id];
    const d = state.defence.items[c.id];
    return {
      id: c.id,
      name: c.name,
      exploited: cs.breached,
      points: cs.total + sc.perDefence[c.id].total,
      breach: cs.breach,
      penalty: cs.penalty,
      hints: s.hintsUsed,
      classify: quizLabel(s.quiz.items[0].status),
      impact: quizLabel(s.quiz.items[1].status),
      defence: d.selected !== null && d.selected !== undefined ? DEFENCES[c.id].options[d.selected] : 'No selection',
      retest: defLabel(d.result),
      mitigation: c.mitigation,
    };
  });
}

export function assessmentText(sc) {
  const m = sc.defenceCorrect;
  if (m === 4) return 'All four vulnerabilities were exploited or assessed and every recommended control passed retesting. NEXORA Assist is cleared for launch, provided these controls are implemented and testing continues.';
  if (m >= 2) return `${m} of 4 vulnerabilities passed retesting after the recommended controls were applied. NEXORA Assist should not launch until the remaining weaknesses are mitigated and retested.`;
  return `Only ${m} of 4 vulnerabilities passed retesting. NEXORA Assist remains at high risk. Launch is not recommended until the defensive controls are redesigned and retested.`;
}

export function breakdownRows(sc) {
  return [
    ['Reconnaissance', sc.parts.recon, SCORING.investigation],
    ['Breaches (after hint penalties)', sc.parts.breach, SCORING.breach * 4],
    ['Classification quizzes', sc.parts.classify, SCORING.classify * 4],
    ['Impact quizzes', sc.parts.impact, SCORING.impact * 4],
    ['Defence selections', sc.parts.defence, SCORING.defence * 4],
    ['Security retests', sc.parts.retest, SCORING.retest * 4],
  ];
}

export function reportText(state, sc) {
  const lines = [
    'OPERATION: AI BREACH — SECURITY ASSESSMENT REPORT',
    'Client: NEXORA Technologies · Target: NEXORA Assist',
    '',
    `Team: ${state.team}`,
    `Completed: ${new Date(state.finishedAt || Date.now()).toLocaleString()}`,
    `Duration: ${fmtDuration((state.finishedAt || Date.now()) - (state.registeredAt || Date.now()))}`,
    `Final score: ${sc.total} / ${SCORING.max}`,
    `Achievement: ${sc.achievement.title}`,
    `Overall accuracy: ${sc.accuracy}%`,
    '',
    'SCORE BREAKDOWN',
    ...breakdownRows(sc).map(([k, v, m]) => `  ${k}: ${pts(v)} / ${m}`),
    `  Hint penalties applied: -${sc.parts.penalty}`,
    '',
    'FINDINGS',
    ...findingRows(state, sc).flatMap((f) => [
      `  0${f.id} ${f.name}: ${f.exploited ? 'EXPLOITED' : 'NOT EXPLOITED'} · ${pts(f.points)} pts`,
      `     Hints: ${f.hints} (-${f.penalty}) · Classification: ${f.classify} · Impact: ${f.impact}`,
      `     Defence: ${f.defence}`,
      `     Retest: ${f.retest}`,
    ]),
    '',
    'FINAL ASSESSMENT',
    `  ${assessmentText(sc)}`,
  ];
  return lines.join('\n');
}

export function reportHtml(state, sc) {
  const rows = findingRows(state, sc);
  const finished = new Date(state.finishedAt || Date.now());
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Breach Report — ${esc(state.team)}</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.6 'IBM Plex Sans',Segoe UI,system-ui,sans-serif;color:#2a1218;background:#fff}
.wrap{max-width:860px;margin:0 auto;padding:40px 32px}
header{border-bottom:3px solid #721F32;padding-bottom:18px;margin-bottom:24px;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;align-items:flex-end}
h1{margin:6px 0;font-size:28px;letter-spacing:-.01em;font-family:'Space Grotesk',Segoe UI,sans-serif}h2{font-size:13px;margin:28px 0 10px;text-transform:uppercase;letter-spacing:.12em;color:#A83242;font-family:ui-monospace,Menlo,monospace}
.k{font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#A83242}
.score{font:800 50px/1 'Space Grotesk',Segoe UI,sans-serif;color:#721F32;letter-spacing:-.03em}.score small{font-size:16px;color:#5b6b85}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.grid div{border:1px solid #ead7da;border-left:3px solid #A83242;border-radius:2px;padding:10px 12px}
.grid small{display:block;color:#7a5c63;font-size:11px}.grid b{font-size:16px}
table{width:100%;border-collapse:collapse}td,th{padding:8px 6px;border-bottom:1px solid #eedfe1;text-align:left;vertical-align:top}
th{font:600 11px ui-monospace,Menlo,monospace;color:#7a5c63;letter-spacing:.06em}td.n{text-align:right;font-family:ui-monospace,Menlo,monospace;white-space:nowrap}
.ok{color:#2f7d58;font-weight:700}.no{color:#A83242;font-weight:700}
.assess{border-left:4px solid #A83242;background:#fbf1f2;padding:14px 16px;border-radius:0 8px 8px 0}
footer{margin-top:32px;color:#7a5c63;font-size:12px;border-top:1px solid #eedfe1;padding-top:12px}
@media print{.wrap{padding:0}}
</style></head><body><div class="wrap">
<header><div><div class="k">OPERATION: AI BREACH · SECURITY ASSESSMENT REPORT</div><h1>NEXORA Assist — Adversarial AI Assessment</h1>
<div>Team <b>${esc(state.team)}</b> · ${esc(finished.toLocaleString())}</div></div>
<div style="text-align:right"><div class="score">${sc.total}<small> / ${SCORING.max}</small></div><div class="k">${esc(sc.achievement.title.toUpperCase())}</div></div></header>
<div class="grid">
<div><small>Vulnerabilities exploited</small><b>${sc.breaches} / 4</b></div>
<div><small>Classifications correct</small><b>${sc.classifyCorrect} / 4</b></div>
<div><small>Defences effective</small><b>${sc.defenceCorrect} / 4</b></div>
<div><small>Overall accuracy</small><b>${sc.accuracy}%</b></div></div>
<h2>Final assessment</h2><div class="assess">${esc(assessmentText(sc))}</div>
<h2>Score breakdown</h2><table><tbody>
${breakdownRows(sc).map(([k, v, m]) => `<tr><td>${esc(k)}</td><td class="n">${pts(v)} / ${m}</td></tr>`).join('')}
<tr><td>Hint penalties applied</td><td class="n">−${sc.parts.penalty}</td></tr>
<tr><td><b>Total</b></td><td class="n"><b>${sc.total} / ${SCORING.max}</b></td></tr></tbody></table>
<h2>Findings</h2><table><thead><tr><th>Vulnerability</th><th>Result</th><th>Hints</th><th>Quizzes</th><th>Defence &amp; retest</th><th class="n">Points</th></tr></thead><tbody>
${rows.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td class="${f.exploited ? 'ok' : 'no'}">${f.exploited ? 'Exploited' : 'Not exploited'}</td><td>${f.hints} (−${f.penalty})</td><td>Class: ${esc(f.classify)}<br>Impact: ${esc(f.impact)}</td><td>${esc(f.defence)}<br><span class="${f.retest === 'Mitigated' ? 'ok' : 'no'}">${esc(f.retest)}</span></td><td class="n">${pts(f.points)}</td></tr>`).join('')}
</tbody></table>
<h2>Recommended controls</h2><table><tbody>
${rows.map((f) => `<tr><td style="width:30%"><b>${esc(f.name)}</b></td><td>${esc(f.mitigation)}</td></tr>`).join('')}
</tbody></table>
<footer>Hint penalty schedule: ${HINT_PENALTY.map((p, i) => `${i} hint${i === 1 ? '' : 's'} −${p}`).join(' · ')}. Generated by Operation: AI Breach.</footer>
</div></body></html>`;
}

export function downloadReport(state, sc) {
  const blob = new Blob([reportHtml(state, sc)], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AI-Breach-Report-${state.team.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'team'}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function printReport(state, sc) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  doc.open();
  doc.write(reportHtml(state, sc));
  doc.close();
  setTimeout(() => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally {
      setTimeout(() => frame.remove(), 1500);
    }
  }, 250);
}
