// Double Dusk — spot the difference across three painted scenes.
// Click a difference in either panel (or aim the keyboard crosshair and
// press Enter). Find all eight before the clock runs out: streaks multiply
// the score, wrong clicks cost eight seconds, hints pulse a ring around a
// difference still hiding, and the magnifier (M, or hold Shift) zooms the
// panel under your cursor. P pauses, R restarts the scene, U mutes.

import { LEVELS, PANEL_W, PANEL_H, drawScene } from './scenes.js';

const W = 1280;
const H = 720;
const PANEL_Y = 92;
const PANEL_X = [24, 656];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  level: 0,
  phase: 'playing', // playing | paused | complete | timeup | campaign
  found: new Set(),
  score: 0,
  campaign: 0,
  streak: 0,
  mistakes: 0,
  hintsLeft: 3,
  timeLeft: LEVELS[0].time,
  message: 'Find the 8 differences — click either picture.',
  hintId: null,
  hintUntil: 0,
  wrong: null, // {panel, x, y, until}
  pop: null, // {id, until} ring pulse on the newest find
  magnifier: false,
  muted: false,
  best: 0,
  t: 0,
  lastTick: performance.now(),
  frozen: Boolean(shot),
};

try {
  state.best = Number(localStorage.getItem('double-dusk-best') || 0) || 0;
} catch { /* private mode: no best score, still playable */ }

const mouse = { x: -100, y: -100, shift: false };
const kb = { active: false, panel: 0, x: 300, y: 260 };
let buttons = [];

// ---- sound: tiny WebAudio chimes, no files --------------------------------

let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.08, when = 0) {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + when;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* no audio in this browser: play silent */ }
}
const sfx = {
  found: () => { beep(880, 0.14); beep(1318, 0.2, 'sine', 0.07, 0.08); },
  wrong: () => beep(164, 0.22, 'triangle', 0.1),
  hint: () => beep(1174, 0.16, 'sine', 0.06),
  complete: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.24, 'sine', 0.08, i * 0.13)),
  timeup: () => [392, 330, 262].forEach((f, i) => beep(f, 0.26, 'triangle', 0.08, i * 0.16)),
};

// ---- level flow ------------------------------------------------------------

function startLevel(index, keepCampaign = true) {
  state.level = index;
  state.phase = 'playing';
  state.found = new Set();
  state.streak = 0;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.timeLeft = LEVELS[index].time;
  state.hintId = null;
  state.wrong = null;
  state.pop = null;
  if (!keepCampaign) state.campaign = 0;
  state.score = state.campaign;
  state.message = `${LEVELS[index].name} — find the 8 differences. Click either picture.`;
  announce(state.message);
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function remaining() {
  return LEVELS[state.level].diffs.length - state.found.size;
}

function guess(panel, x, y) {
  if (state.phase !== 'playing') return;
  const diffs = LEVELS[state.level].diffs;
  const hit = diffs.find((d) => !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    state.found.add(hit.id);
    state.streak += 1;
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    state.pop = { id: hit.id, until: state.t + 0.9 };
    state.message = `Found: ${hit.label}. +${gained} — ${remaining()} to go.`;
    sfx.found();
    announce(state.message);
    if (remaining() === 0) completeLevel();
  } else {
    const already = diffs.some((d) => state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
    if (already) {
      state.message = 'That one is already circled — keep hunting.';
      return;
    }
    state.mistakes += 1;
    state.streak = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 8);
    state.wrong = { panel, x, y, until: state.t + 0.8 };
    state.message = 'Not a difference — eight seconds gone.';
    sfx.wrong();
    announce(state.message);
    if (state.timeLeft <= 0) timeUp();
  }
}

function useHint() {
  if (state.phase !== 'playing') return;
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left in this scene.';
    return;
  }
  const hiding = LEVELS[state.level].diffs.filter((d) => !state.found.has(d.id));
  if (!hiding.length) return;
  const pick = hiding[Math.floor(Math.random() * hiding.length)];
  state.hintsLeft -= 1;
  state.hintId = pick.id;
  state.hintUntil = state.t + 2.6;
  state.score = Math.max(state.campaign, state.score - 50);
  state.message = 'A hint ring pulses around one hiding difference. −50';
  sfx.hint();
}

function stars() {
  if (state.mistakes === 0 && state.hintsLeft === 3) return 3;
  if (state.mistakes <= 2 && state.hintsLeft >= 1) return 2;
  return 1;
}

function completeLevel() {
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus;
  state.campaign = state.score;
  state.phase = state.level === LEVELS.length - 1 ? 'campaign' : 'complete';
  state.message = `Scene complete! Time bonus +${bonus}.`;
  sfx.complete();
  announce(state.message);
  if (state.phase === 'campaign' && state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('double-dusk-best', String(state.best)); } catch { /* ignore */ }
  }
}

function timeUp() {
  state.phase = 'timeup';
  state.message = `Time up — ${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden.`;
  sfx.timeup();
  announce(state.message);
}

// ---- screenshot staging ----------------------------------------------------
// ?shot=play|harbor|garden|complete freezes a mid-game moment so the entry
// screenshots are real renders of this code with markers, unfound
// differences and the remaining counter all on show.

function stageShot() {
  state.t = 2.4;
  if (shot === 'play') {
    startLevel(0, false);
    state.found = new Set(['moon', 'awning', 'cat']);
    state.score = 375;
    state.streak = 3;
    state.timeLeft = 132;
    state.message = 'Found: The crate cat slipped away. +150 — 5 to go.';
    state.pop = { id: 'cat', until: 99 };
  } else if (shot === 'harbor') {
    startLevel(1, false);
    state.campaign = 0;
    state.found = new Set(['lamp', 'sail']);
    state.score = 225;
    state.streak = 2;
    state.timeLeft = 118;
    state.hintsLeft = 2;
    state.hintId = 'buoy';
    state.hintUntil = 99;
    state.message = 'A hint ring pulses around one hiding difference. −50';
    state.pop = { id: 'sail', until: 99 };
  } else if (shot === 'garden') {
    startLevel(2, false);
    state.found = new Set(['banner', 'blossom', 'lantern', 'koi']);
    state.score = 550;
    state.streak = 4;
    state.timeLeft = 96;
    state.message = 'Found: A koi changed colour. +175 — 4 to go.';
    state.pop = { id: 'koi', until: 99 };
  } else if (shot === 'complete') {
    startLevel(0, false);
    state.found = new Set(LEVELS[0].diffs.map((d) => d.id));
    state.score = 900;
    state.timeLeft = 74;
    state.phase = 'complete';
    state.message = 'Scene complete! Time bonus +370.';
  }
}

// ---- rendering -------------------------------------------------------------

function rr(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function label(str, x, y, size, fill, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function drawMarker(x, y, r, index, popScale = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r * popScale, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,40,24,0.55)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * popScale, 0, Math.PI * 2);
  ctx.strokeStyle = '#37e08b';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Numbered badge on the ring.
  const bx = x + r * popScale * 0.72;
  const by = y - r * popScale * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#37e08b';
  ctx.fill();
  ctx.strokeStyle = '#0e2e1c';
  ctx.lineWidth = 2;
  ctx.stroke();
  label(String(index + 1), bx, by + 0.5, 13, '#0e2e1c', 'center', '800', 'system-ui, sans-serif');
}

function drawPanel(panel) {
  const ox = PANEL_X[panel];
  const oy = PANEL_Y;
  // Frame and drop shadow.
  rr(ox - 5, oy - 5, PANEL_W + 10, PANEL_H + 10, 16, 'rgba(0,0,0,0.45)');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ox, oy, PANEL_W, PANEL_H, 12);
  ctx.clip();
  ctx.translate(ox, oy);
  drawScene(ctx, state.level, panel === 1, state.t);
  // Found markers, mirrored on both pictures.
  const diffs = LEVELS[state.level].diffs;
  diffs.forEach((d, i) => {
    if (!state.found.has(d.id)) return;
    const popping = state.pop && state.pop.id === d.id && state.t < state.pop.until;
    const scale = popping && !state.frozen ? 1 + 0.35 * Math.max(0, state.pop.until - state.t) : 1;
    drawMarker(d.x, d.y, Math.min(34, d.r * 0.78), i, scale);
  });
  // Hint pulse.
  if (state.hintId && state.t < state.hintUntil) {
    const d = diffs.find((v) => v.id === state.hintId);
    if (d && !state.found.has(d.id)) {
      const pulse = state.frozen ? 40 : 34 + Math.sin(state.t * 7) * 9;
      ctx.beginPath();
      ctx.arc(d.x, d.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Wrong-click X.
  if (state.wrong && state.wrong.panel === panel && state.t < state.wrong.until) {
    const { x, y } = state.wrong;
    ctx.strokeStyle = '#ff5d6c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 15, y - 15); ctx.lineTo(x - 15, y + 15);
    ctx.stroke();
  }
  // Keyboard crosshair.
  if (kb.active && kb.panel === panel && state.phase === 'playing') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(kb.x, kb.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    for (const [dx, dy] of [[-30, 0], [30, 0], [0, -30], [0, 30]]) {
      ctx.beginPath();
      ctx.moveTo(kb.x + dx * 0.72, kb.y + dy * 0.72);
      ctx.lineTo(kb.x + dx, kb.y + dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(kb.x, kb.y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
  }
  ctx.restore();
  rr(ox - 1.5, oy - 1.5, PANEL_W + 3, PANEL_H + 3, 13, null);
  ctx.strokeStyle = 'rgba(255,217,160,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Corner tag: which picture is which.
  rr(ox + 12, oy + 12, panel === 0 ? 104 : 118, 28, 14, 'rgba(16,12,32,0.72)');
  label(panel === 0 ? 'ORIGINAL' : 'SPOT IT HERE', ox + 24, oy + 27, 13, '#ffd9a0', 'left', '800', 'system-ui, sans-serif');
}

function drawMagnifier() {
  if (!state.magnifier && !mouse.shift) return;
  if (state.phase !== 'playing') return;
  const panel = PANEL_X.findIndex((ox) => mouse.x >= ox && mouse.x <= ox + PANEL_W && mouse.y >= PANEL_Y && mouse.y <= PANEL_Y + PANEL_H);
  if (panel < 0) return;
  const px = mouse.x - PANEL_X[panel];
  const py = mouse.y - PANEL_Y;
  const R = 98;
  const zoom = 1.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(mouse.x, mouse.y);
  ctx.scale(zoom, zoom);
  ctx.translate(-px, -py);
  drawScene(ctx, state.level, panel === 1, state.t);
  const diffs = LEVELS[state.level].diffs;
  diffs.forEach((d, i) => {
    if (state.found.has(d.id)) drawMarker(d.x, d.y, Math.min(34, d.r * 0.78), i);
  });
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, R + 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,14,40,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  label(`${zoom.toFixed(1)}×`, mouse.x, mouse.y + R - 16, 15, '#ffd166', 'center', '800', 'system-ui, sans-serif');
}

function button(id, x, y, w, h, str, fill = '#3a2a5e', ink = '#f6ead2') {
  rr(x, y, w, h, 12, fill);
  ctx.strokeStyle = 'rgba(255,217,160,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(str, x + w / 2, y + h / 2 + 0.5, 16, ink, 'center', '700', 'system-ui, sans-serif');
  buttons.push({ id, x, y, w, h });
}

function drawHud() {
  // Title block.
  label('Double Dusk', 24, 30, 31, '#ffd9a0');
  label('SPOT THE DIFFERENCE', 25, 58, 12.5, '#b8a6d9', 'left', '800', 'system-ui, sans-serif');
  // Scene name + level dots.
  const lvl = LEVELS[state.level];
  label(`${state.level + 1}. ${lvl.name}`, 330, 30, 24, '#f6ead2', 'center');
  label(lvl.subtitle, 330, 57, 14, '#b8a6d9', 'center', '400');
  for (let i = 0; i < LEVELS.length; i++) {
    ctx.beginPath();
    ctx.arc(446 + i * 26, 34, 9, 0, Math.PI * 2);
    ctx.fillStyle = i === state.level ? '#ffd166' : '#453366';
    ctx.fill();
    label(String(i + 1), 446 + i * 26, 35, 12, i === state.level ? '#33204f' : '#cfc0ec', 'center', '800', 'system-ui, sans-serif');
    buttons.push({ id: `level${i}`, x: 446 + i * 26 - 12, y: 20, w: 24, h: 28 });
  }
  // Remaining counter — the number the whole game turns on.
  rr(548, 10, 196, 62, 16, '#241640');
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  label(String(remaining()), 590, 42, 42, '#ffd166', 'center', '800', 'system-ui, sans-serif');
  label(remaining() === 1 ? 'DIFFERENCE' : 'DIFFERENCES', 624, 28, 13, '#f6ead2', 'left', '800', 'system-ui, sans-serif');
  label('LEFT TO FIND', 624, 45, 13, '#f6ead2', 'left', '800', 'system-ui, sans-serif');
  // Found dots under the counter text.
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(630 + i * 13, 62, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#37e08b' : '#453366';
    ctx.fill();
  }
  // Score, streak, clock.
  label('SCORE', 772, 22, 12, '#b8a6d9', 'left', '800', 'system-ui, sans-serif');
  label(String(state.score), 772, 50, 30, '#f6ead2', 'left', '800', 'system-ui, sans-serif');
  if (state.streak >= 2) label(`streak ×${state.streak}`, 772, 70, 13, '#37e08b', 'left', '700', 'system-ui, sans-serif');
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  label('TIME', 902, 22, 12, '#b8a6d9', 'left', '800', 'system-ui, sans-serif');
  label(`${mm}:${ss}`, 902, 50, 30, secs <= 20 ? '#ff5d6c' : '#f6ead2', 'left', '800', 'system-ui, sans-serif');
  rr(902, 64, 104, 7, 3.5, '#453366');
  rr(902, 64, 104 * Math.max(0, state.timeLeft / lvl.time), 7, 3.5, secs <= 20 ? '#ff5d6c' : '#ffd166');
  // Action buttons.
  button('hint', 1030, 14, 104, 40, `Hint (${state.hintsLeft})`, state.hintsLeft ? '#6d4a1f' : '#3a2a5e');
  button('lens', 1146, 14, 110, 40, state.magnifier ? 'Lens on' : 'Lens (M)', state.magnifier ? '#1f5d4a' : '#3a2a5e');
  button('pause', 1030, 60, 104, 30, state.phase === 'paused' ? 'Resume' : 'Pause (P)');
  button('restart', 1146, 60, 110, 30, 'Restart (R)');
}

function drawBottom() {
  rr(24, 626, 1232, 82, 16, 'rgba(28,20,52,0.92)');
  ctx.strokeStyle = 'rgba(255,217,160,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(state.message, 48, 650, 19, '#f6ead2', 'left', '600', 'system-ui, sans-serif');
  // Found list as chips; unfound stay as question marks.
  const diffs = LEVELS[state.level].diffs;
  let x = 48;
  diffs.forEach((d, i) => {
    const got = state.found.has(d.id);
    const str = got ? `${i + 1} ✓` : `${i + 1} ?`;
    rr(x, 668, 52, 28, 14, got ? '#1f5d3a' : '#33255c');
    label(str, x + 26, 683, 14, got ? '#b8f1cc' : '#9a86c4', 'center', '800', 'system-ui, sans-serif');
    x += 62;
  });
  label('Click either picture · Arrows + Enter aim · H hint · M magnifier · P pause · U sound', 1232, 683, 14.5, '#9a86c4', 'right', '400', 'system-ui, sans-serif');
  if (state.best > 0) label(`Best campaign: ${state.best}`, 1232, 650, 14.5, '#b8a6d9', 'right', '400', 'system-ui, sans-serif');
}

function drawOverlay() {
  if (state.phase === 'playing') return;
  ctx.fillStyle = 'rgba(14,10,30,0.62)';
  ctx.fillRect(0, PANEL_Y - 8, W, PANEL_H + 16);
  const cx = W / 2;
  rr(cx - 300, 252, 600, 238, 22, '#241640');
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  if (state.phase === 'paused') {
    label('Paused', cx, 322, 44, '#ffd9a0', 'center');
    label('The pictures are waiting. Press P or Resume.', cx, 372, 18, '#cfc0ec', 'center', '400', 'system-ui, sans-serif');
    button('resume', cx - 110, 404, 220, 48, 'Resume');
  } else if (state.phase === 'complete' || state.phase === 'campaign') {
    const last = state.phase === 'campaign';
    label(last ? 'Campaign complete!' : 'Scene complete!', cx, 300, 40, '#ffd9a0', 'center');
    const s = stars();
    label('★'.repeat(s) + '☆'.repeat(3 - s), cx, 344, 38, '#ffd166', 'center');
    label(
      last
        ? `All three scenes solved. Final score ${state.score}${state.best ? ` · best ${state.best}` : ''}`
        : `${LEVELS[state.level].name} solved — score ${state.score}, ${state.mistakes} wrong click${state.mistakes === 1 ? '' : 's'}.`,
      cx, 386, 18, '#f6ead2', 'center', '400', 'system-ui, sans-serif',
    );
    button(last ? 'again' : 'next', cx - 130, 416, 260, 50, last ? 'Play again' : `Next: ${LEVELS[state.level + 1].name} →`, '#6d4a1f');
  } else if (state.phase === 'timeup') {
    label('Time up', cx, 306, 42, '#ff8fa3', 'center');
    label(state.message, cx, 356, 18, '#f6ead2', 'center', '400', 'system-ui, sans-serif');
    label(`Found ${state.found.size} of 8 · score ${state.score}`, cx, 388, 17, '#cfc0ec', 'center', '400', 'system-ui, sans-serif');
    button('retry', cx - 110, 416, 220, 50, 'Try this scene again', '#6d4a1f');
  }
}

function draw() {
  buttons = [];
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1d1440');
  bg.addColorStop(0.55, '#2a1a47');
  bg.addColorStop(1, '#17102c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawHud();
  drawPanel(0);
  drawPanel(1);
  // VS badge between the panels.
  ctx.beginPath();
  ctx.arc(640, PANEL_Y + PANEL_H / 2, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  ctx.strokeStyle = '#33204f';
  ctx.lineWidth = 3;
  ctx.stroke();
  label('vs', 640, PANEL_Y + PANEL_H / 2 + 1, 17, '#33204f', 'center', '800', 'Georgia, serif');
  drawBottom();
  drawMagnifier();
  drawOverlay();
}

// ---- input -----------------------------------------------------------------

function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (ev.clientX - rect.left - ox) / scale, y: (ev.clientY - rect.top - oy) / scale };
}

function pressButton(id) {
  if (id === 'hint') useHint();
  else if (id === 'lens') state.magnifier = !state.magnifier;
  else if (id === 'pause') togglePause();
  else if (id === 'resume') togglePause();
  else if (id === 'restart') startLevel(state.level);
  else if (id === 'retry') startLevel(state.level);
  else if (id === 'next') startLevel(state.level + 1);
  else if (id === 'again') startLevel(0, false);
  else if (id.startsWith('level')) startLevel(Number(id.slice(5)), false);
}

function togglePause() {
  if (state.phase === 'playing') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'playing';
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toLogical(ev);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.shift = ev.shiftKey;
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = toLogical(ev);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.shift = ev.shiftKey;
  const btn = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  if (state.phase !== 'playing') return;
  const panel = PANEL_X.findIndex((ox) => p.x >= ox && p.x <= ox + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H);
  if (panel >= 0) {
    kb.active = false;
    guess(panel, p.x - PANEL_X[panel], p.y - PANEL_Y);
  }
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  const step = ev.shiftKey ? 26 : 13;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  if (key === 'arrowleft' || key === 'a') { kb.active = true; kb.x = Math.max(8, kb.x - step); }
  else if (key === 'arrowright' || key === 'd') { kb.active = true; kb.x = Math.min(PANEL_W - 8, kb.x + step); }
  else if (key === 'arrowup' || key === 'w') { kb.active = true; kb.y = Math.max(8, kb.y - step); }
  else if (key === 'arrowdown' || key === 's') { kb.active = true; kb.y = Math.min(PANEL_H - 8, kb.y + step); }
  else if (key === 'tab') { ev.preventDefault(); kb.active = true; kb.panel = 1 - kb.panel; }
  else if (key === 'enter' || key === ' ') {
    if (state.phase === 'complete') startLevel(state.level + 1);
    else if (state.phase === 'campaign') startLevel(0, false);
    else if (state.phase === 'timeup') startLevel(state.level);
    else if (kb.active) guess(kb.panel, kb.x, kb.y);
  }
  else if (key === 'h') useHint();
  else if (key === 'm') state.magnifier = !state.magnifier;
  else if (key === 'p') togglePause();
  else if (key === 'r') startLevel(state.level);
  else if (key === 'n' && state.phase === 'complete') startLevel(state.level + 1);
  else if (key === 'u') { state.muted = !state.muted; state.message = state.muted ? 'Sound off.' : 'Sound on.'; }
  else if (['1', '2', '3'].includes(key)) startLevel(Number(key) - 1, false);
});

// ---- main loop -------------------------------------------------------------

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (!state.frozen) {
    state.t += dt;
    if (state.phase === 'playing') {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        timeUp();
      }
    }
  }
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (rect.width - W * scale) / 2, dpr * (rect.height - H * scale) / 2);
  draw();
  requestAnimationFrame(frame);
}

if (shot) stageShot();
else startLevel(0, false);
requestAnimationFrame(frame);
