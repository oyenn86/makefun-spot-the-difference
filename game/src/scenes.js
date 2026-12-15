// Double Dusk — the three painted scenes. Every scene is drawn twice, once
// as the original and once with its eight differences flipped, from the same
// code: a painter receives `alt(id)`, true only on the right-hand panel for
// the difference with that id. Panel space is 600x520; the difference list
// below is the single source of truth for where a click counts.

export const PANEL_W = 600;
export const PANEL_H = 520;

export const LEVELS = [
  {
    name: 'Pasar Malam',
    subtitle: 'Night market at dusk',
    time: 180,
    diffs: [
      { id: 'moon', x: 80, y: 74, r: 40, label: 'The moon changed its face' },
      { id: 'cabin', x: 472, y: 66, r: 36, label: 'A ferris-wheel cabin changed colour' },
      { id: 'bulb', x: 172, y: 228, r: 34, label: 'One string-light bulb is different' },
      { id: 'awning', x: 122, y: 252, r: 44, label: 'The warung awning changed stripes' },
      { id: 'sign', x: 300, y: 338, r: 42, label: 'The food cart sells something else' },
      { id: 'lantern', x: 508, y: 326, r: 36, label: 'A hanging lantern vanished' },
      { id: 'cat', x: 98, y: 448, r: 40, label: 'The crate cat slipped away' },
      { id: 'balloon', x: 392, y: 392, r: 40, label: 'One balloon changed colour' },
    ],
  },
  {
    name: 'Harbor at Dawn',
    subtitle: 'First light on the water',
    time: 180,
    diffs: [
      { id: 'lamp', x: 96, y: 140, r: 40, label: 'The lighthouse lamp went dark' },
      { id: 'gulls', x: 238, y: 92, r: 42, label: 'A gull left the flock' },
      { id: 'flag', x: 330, y: 196, r: 34, label: 'The mast flag changed colour' },
      { id: 'sail', x: 368, y: 300, r: 48, label: 'The big sail changed colour' },
      { id: 'window', x: 545, y: 314, r: 36, label: 'A harbour house window went dark' },
      { id: 'boat', x: 478, y: 392, r: 44, label: 'The little rowboat is gone' },
      { id: 'barrel', x: 152, y: 452, r: 40, label: 'A dock barrel changed colour' },
      { id: 'buoy', x: 392, y: 462, r: 38, label: 'The buoy changed its stripes' },
    ],
  },
  {
    name: 'Temple Garden',
    subtitle: 'Sakura, stone and still water',
    time: 200,
    diffs: [
      { id: 'ornament', x: 118, y: 84, r: 38, label: 'The pagoda finial changed' },
      { id: 'banner', x: 300, y: 150, r: 42, label: 'The gate banner changed its mark' },
      { id: 'blossom', x: 492, y: 128, r: 46, label: 'A blossom cluster is missing' },
      { id: 'butterfly', x: 392, y: 238, r: 34, label: 'The butterfly changed colour' },
      { id: 'lantern', x: 196, y: 330, r: 40, label: 'The stone lantern went out' },
      { id: 'bridge', x: 402, y: 356, r: 48, label: 'The bridge lost a railing post' },
      { id: 'koi', x: 268, y: 452, r: 44, label: 'A koi changed colour' },
      { id: 'frog', x: 500, y: 458, r: 38, label: 'The frog hopped away' },
    ],
  },
];

// ---- tiny drawing helpers -------------------------------------------------

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circle(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function rect(c, x, y, w, h, fill) {
  if (fill) c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function rr(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke();
}

function text(c, str, x, y, size, fill, align = 'center', weight = '700') {
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = fill;
  c.fillText(str, x, y);
}

function skyGradient(c, stops, h = PANEL_H) {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  rect(c, 0, 0, PANEL_W, h, g);
}

function stars(c, seed, count, maxY, t) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * PANEL_W;
    const y = rnd() * maxY;
    const r = 0.8 + rnd() * 1.7;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 1.7));
    c.globalAlpha = tw;
    circle(c, x, y, r, '#fff7dd');
  }
  c.globalAlpha = 1;
}

function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  circle(c, x, y, r, g);
}

// A string of festoon bulbs sagging between two points. `special` marks the
// index of the bulb a difference can recolour.
function festoon(c, x1, y1, x2, y2, sag, bulbs, t, special = -1, specialCol = null) {
  const cols = ['#ffd166', '#ff8fa3', '#8ecae6', '#b8f1cc', '#ffb703'];
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = x1 + (x2 - x1) * u;
    const y = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.strokeStyle = 'rgba(20,14,40,0.85)';
  c.lineWidth = 2;
  c.stroke();
  for (let i = 0; i < bulbs; i++) {
    const u = (i + 0.5) / bulbs;
    const x = x1 + (x2 - x1) * u;
    const y = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag;
    const col = i === special && specialCol ? specialCol : cols[i % cols.length];
    glow(c, x, y + 7, 17, 'rgba(255,205,110,0.35)');
    line(c, x, y, x, y + 5, '#241a3d', 2);
    circle(c, x, y + 9, 4.6, col);
    circle(c, x - 1.4, y + 7.4, 1.5, 'rgba(255,255,255,0.85)');
  }
}

function person(c, x, y, s, coat, skin = '#e8b48c', hat = null) {
  // y is the ground line; s scales a ~64px figure.
  ellipse(c, x, y + 2, 13 * s, 3.4 * s, 'rgba(0,0,0,0.30)');
  poly(c, [[x - 8 * s, y], [x - 5 * s, y - 34 * s], [x + 5 * s, y - 34 * s], [x + 8 * s, y]], coat);
  line(c, x - 5 * s, y - 30 * s, x - 12 * s, y - 12 * s, coat, 4.4 * s);
  line(c, x + 5 * s, y - 30 * s, x + 12 * s, y - 14 * s, coat, 4.4 * s);
  circle(c, x, y - 42 * s, 7.4 * s, skin);
  c.beginPath();
  c.arc(x, y - 44 * s, 7.6 * s, Math.PI, Math.PI * 2);
  c.fillStyle = hat || '#2b2135';
  c.fill();
  if (hat) rect(c, x - 10 * s, y - 45 * s, 20 * s, 2.6 * s, hat);
}

function lantern(c, x, y, r, col, lit = true) {
  if (lit) glow(c, x, y, r * 2.6, 'rgba(255,190,90,0.40)');
  ellipse(c, x, y, r * 0.82, r, col);
  c.strokeStyle = 'rgba(90,30,20,0.45)';
  c.lineWidth = 1.4;
  for (const u of [-0.55, -0.28, 0, 0.28, 0.55]) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(u) * r * 1.5 + 1, r * 0.97, 0, 0, Math.PI * 2);
    c.stroke();
  }
  rect(c, x - r * 0.34, y - r - 3, r * 0.68, 5, '#7a3b1e');
  rect(c, x - r * 0.34, y + r - 2, r * 0.68, 5, '#7a3b1e');
  line(c, x, y + r + 3, x, y + r + 13, '#d9a441', 2);
  circle(c, x, y + r + 15, 2.6, '#d9a441');
}

// ---- scene 1: Pasar Malam --------------------------------------------------

function paintMarket(c, alt, t) {
  skyGradient(c, [[0, '#1d1440'], [0.42, '#4b2560'], [0.72, '#9c3d63'], [1, '#e07a4f']], 380);
  stars(c, 71, 90, 210, t);

  // Moon: crescent on the left panel, full on the right.
  glow(c, 80, 74, 62, 'rgba(255,240,200,0.35)');
  circle(c, 80, 74, 30, '#f7e8b8');
  if (!alt('moon')) circle(c, 94, 64, 26, '#33204f');
  else {
    circle(c, 70, 66, 5, '#e5d194');
    circle(c, 90, 84, 4, '#e5d194');
    circle(c, 84, 60, 3, '#e5d194');
  }

  // Distant rooftops and a mosque dome silhouette.
  c.fillStyle = '#2a1a47';
  c.beginPath();
  c.moveTo(0, 348);
  for (const [x, y] of [[0, 318], [52, 318], [70, 300], [118, 300], [136, 322], [196, 322], [214, 306], [300, 306], [318, 326], [600, 326], [600, 348]]) c.lineTo(x, y);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(258, 308, 26, Math.PI, 0);
  c.fill();
  line(c, 258, 282, 258, 262, '#2a1a47', 4);
  circle(c, 258, 258, 4, '#2a1a47');
  const rndWin = seeded(9);
  for (let i = 0; i < 26; i++) {
    const x = 8 + rndWin() * 330;
    const y = 312 + rndWin() * 26;
    rect(c, x, y, 4, 5, rndWin() > 0.4 ? 'rgba(255,205,110,0.85)' : 'rgba(120,90,160,0.5)');
  }

  // Ferris wheel, back right. Top cabin is the recolour difference.
  const fx = 472, fy = 178, fr = 112;
  line(c, fx - 52, 352, fx, fy, '#241640', 7);
  line(c, fx + 52, 352, fx, fy, '#241640', 7);
  c.beginPath();
  c.arc(fx, fy, fr, 0, Math.PI * 2);
  c.strokeStyle = '#3a2560';
  c.lineWidth = 5;
  c.stroke();
  c.beginPath();
  c.arc(fx, fy, fr - 26, 0, Math.PI * 2);
  c.lineWidth = 2.4;
  c.stroke();
  const cabinCols = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#9b5de5', '#00bbf9', '#f15bb5', '#fee440'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const x = fx + Math.cos(a) * fr;
    const y = fy + Math.sin(a) * fr;
    line(c, fx, fy, x, y, 'rgba(58,37,96,0.8)', 2.4);
    line(c, x, y, x, y + 8, '#241640', 3);
    const col = i === 0 && alt('cabin') ? '#2a9d8f' : cabinCols[i];
    rr(c, x - 15, y + 8, 30, 24, 6, col);
    rr(c, x - 10, y + 13, 20, 10, 3, 'rgba(255,244,214,0.92)');
    poly(c, [[x - 17, y + 9], [x, y - 2], [x + 17, y + 9]], '#241640');
  }
  circle(c, fx, fy, 10, '#ffd166');
  circle(c, fx, fy, 5, '#e07a4f');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const on = Math.sin(t * 3 + i * 1.3) > -0.2;
    circle(c, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 2.6, on ? '#ffe9a8' : '#8a6db8');
  }

  // Ground: warm packed earth with a lit midway.
  rect(c, 0, 348, PANEL_W, 172, '#46304e');
  ellipse(c, 300, 512, 330, 42, '#553a58');
  const rndPeb = seeded(31);
  for (let i = 0; i < 70; i++) {
    ellipse(c, rndPeb() * PANEL_W, 356 + rndPeb() * 156, 3 + rndPeb() * 7, 1.6 + rndPeb() * 2.4, rndPeb() > 0.5 ? 'rgba(255,190,130,0.13)' : 'rgba(0,0,0,0.18)');
  }
  ellipse(c, 300, 492, 120, 13, 'rgba(255,170,90,0.16)');

  // Festoon strings across the midway; one bulb on the middle string differs.
  festoon(c, 6, 96, 300, 116, 44, 13, t);
  festoon(c, 300, 116, 594, 92, 40, 13, t);
  festoon(c, 20, 196, 300, 176, 34, 12, t, 6, alt('bulb') ? '#39d0ff' : null);
  festoon(c, 300, 176, 580, 200, 30, 12, t);
  // Bunting flags under the top-left string.
  const flagCols = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#9b5de5'];
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = 24 + u * 250;
    const y = 150 + Math.sin(u * Math.PI) * 26;
    poly(c, [[x - 9, y], [x + 9, y], [x, y + 17]], flagCols[i % flagCols.length]);
  }

  // Left warung stall with striped awning (stripe colour difference).
  rect(c, 34, 282, 176, 108, '#6d3b2a');
  rect(c, 34, 282, 176, 10, '#54301f');
  for (let i = 0; i < 7; i++) {
    const stripe = i % 2 === 0 ? (alt('awning') ? '#2a9d8f' : '#d64550') : '#f6ead2';
    poly(c, [[22 + i * 29, 252], [51 + i * 29, 252], [45 + i * 29, 286], [16 + i * 29, 286]], stripe);
  }
  rect(c, 44, 300, 156, 52, '#3a2340');
  for (let i = 0; i < 5; i++) {
    const x = 62 + i * 31;
    rr(c, x, 316, 22, 26, 3, ['#e9c46a', '#f4a261', '#b8f1cc', '#ff8fa3', '#8ecae6'][i]);
    circle(c, x + 11, 310, 6, ['#e63946', '#ffb703', '#2a9d8f', '#f15bb5', '#4361ee'][i]);
  }
  rect(c, 40, 352, 164, 12, '#8a5636');
  text(c, 'WARUNG', 122, 376, 17, '#ffd9a0');
  lantern(c, 48, 316, 13, '#ff9e5e');
  lantern(c, 198, 316, 13, '#ffd166');

  // Centre food cart; the sign word is the difference.
  rect(c, 238, 352, 124, 74, '#7a4a2b');
  rect(c, 230, 340, 140, 14, '#a9713f');
  rr(c, 252, 318, 96, 30, 6, '#f6ead2');
  text(c, alt('sign') ? 'SOTO' : 'SATE', 300, 334, 21, '#b23a48');
  for (let i = 0; i < 6; i++) {
    const x = 252 + i * 19;
    line(c, x, 352, x + 5, 330, '#d9b380', 2.4);
    for (let j = 0; j < 3; j++) circle(c, x + 2 + j * 1.6, 344 - j * 6, 4.2, j % 2 ? '#a9713f' : '#c97b3d');
  }
  for (let i = 0; i < 3; i++) {
    const sx = 272 + i * 28;
    const drift = Math.sin(t * 2 + i * 2.1) * 3;
    c.beginPath();
    c.arc(sx + drift, 306 - (i % 2) * 8, 7, Math.PI * 0.9, Math.PI * 1.9);
    c.strokeStyle = 'rgba(255,240,220,0.55)';
    c.lineWidth = 3;
    c.stroke();
  }
  circle(c, 262, 434, 15, '#2b2135');
  circle(c, 262, 434, 6, '#8a7a68');
  circle(c, 340, 434, 15, '#2b2135');
  circle(c, 340, 434, 6, '#8a7a68');
  rect(c, 246, 386, 108, 8, '#54301f');
  for (let i = 0; i < 4; i++) rr(c, 254 + i * 26, 398, 20, 22, 3, ['#2a9d8f', '#e9c46a', '#e63946', '#8ecae6'][i]);

  // Right stall; one hanging lantern can vanish.
  rect(c, 414, 300, 156, 96, '#5d3550');
  for (let i = 0; i < 6; i++) {
    poly(c, [[406 + i * 29, 272], [435 + i * 29, 272], [430 + i * 29, 302], [401 + i * 29, 302]], i % 2 ? '#f6ead2' : '#4361ee');
  }
  rect(c, 426, 316, 132, 44, '#33204a');
  const rndToy = seeded(47);
  for (let i = 0; i < 8; i++) {
    const x = 438 + (i % 4) * 32;
    const y = 330 + Math.floor(i / 4) * 20;
    circle(c, x, y, 8, ['#ff8fa3', '#ffd166', '#8ecae6', '#b8f1cc'][i % 4]);
    circle(c, x - 3, y - 3, 2.4, 'rgba(255,255,255,0.8)');
    void rndToy;
  }
  text(c, 'MAINAN', 492, 378, 16, '#ffd9a0');
  lantern(c, 428, 330, 12, '#ff8fa3');
  line(c, 508, 302, 508, 312, '#241a3d', 2);
  if (!alt('lantern')) lantern(c, 508, 326, 15, '#ffd166');

  // Crates bottom-left, with the cat that may slip away.
  rr(c, 44, 452, 52, 40, 3, '#8a5636');
  rr(c, 96, 462, 44, 32, 3, '#75502f');
  line(c, 44, 472, 96, 472, '#5d3a20', 3);
  line(c, 96, 478, 140, 478, '#4e341c', 3);
  for (let i = 0; i < 4; i++) circle(c, 56 + i * 13, 448, 7, '#f4a261');
  if (!alt('cat')) {
    ellipse(c, 98, 446, 17, 11, '#3a2c4a');
    circle(c, 84, 436, 9.5, '#3a2c4a');
    poly(c, [[77, 430], [79, 420], [85, 428]], '#3a2c4a');
    poly(c, [[86, 428], [91, 419], [93, 429]], '#3a2c4a');
    circle(c, 81, 436, 1.8, '#ffd166');
    circle(c, 88, 436, 1.8, '#ffd166');
    c.beginPath();
    c.arc(116, 440, 11, -0.4, 1.7);
    c.strokeStyle = '#3a2c4a';
    c.lineWidth = 5;
    c.stroke();
    ellipse(c, 98, 452, 10, 5, '#57456e');
  }

  // Balloon seller's bunch; one balloon recolours.
  const balloons = [[392, 392, '#e63946'], [368, 368, '#ffd166'], [416, 366, '#2a9d8f'], [380, 340, '#9b5de5'], [408, 338, '#ff8fa3']];
  for (let i = 0; i < balloons.length; i++) {
    const [bx, by, col] = balloons[i];
    line(c, 392, 452, bx, by + 16, 'rgba(240,230,255,0.55)', 1.4);
    ellipse(c, bx, by, 15, 18, i === 0 && alt('balloon') ? '#39d0ff' : col);
    ellipse(c, bx - 5, by - 7, 4.4, 6.5, 'rgba(255,255,255,0.45)');
    poly(c, [[bx - 3, by + 17], [bx + 3, by + 17], [bx, by + 22]], i === 0 && alt('balloon') ? '#39d0ff' : col);
  }

  // Midway crowd.
  person(c, 222, 478, 1.05, '#2a9d8f');
  person(c, 252, 486, 0.8, '#e9c46a', '#c97b4a', '#b23a48');
  person(c, 392, 492, 1.1, '#4361ee');
  person(c, 452, 484, 0.95, '#f15bb5', '#8a5636');
  person(c, 548, 480, 1.0, '#f4a261', '#e8b48c', '#2a9d8f');
  person(c, 168, 492, 0.9, '#9b5de5', '#c97b4a');
  // A child pointing at the wheel.
  person(c, 320, 494, 0.62, '#e63946');
  line(c, 326, 472, 344, 452, '#e63946', 4);
}

// ---- scene 2: Harbor at Dawn ----------------------------------------------

function paintHarbor(c, alt, t) {
  skyGradient(c, [[0, '#7fb2d9'], [0.38, '#c9d9e8'], [0.62, '#f7d9a8'], [0.78, '#f4a261']], 360);
  // Rising sun and its glow, back right.
  glow(c, 512, 300, 150, 'rgba(255,190,110,0.55)');
  circle(c, 512, 300, 42, '#ffd98e');
  circle(c, 512, 300, 34, '#ffe9b8');
  // Layered dawn clouds.
  const cloud = (x, y, s, col) => {
    ellipse(c, x, y, 52 * s, 15 * s, col);
    ellipse(c, x - 34 * s, y + 5 * s, 34 * s, 11 * s, col);
    ellipse(c, x + 36 * s, y + 5 * s, 38 * s, 12 * s, col);
    ellipse(c, x + 4 * s, y - 10 * s, 30 * s, 13 * s, col);
  };
  cloud(150, 66, 1.0, 'rgba(255,240,225,0.9)');
  cloud(420, 52, 0.8, 'rgba(255,235,220,0.85)');
  cloud(300, 128, 0.65, 'rgba(247,205,180,0.8)');
  cloud(548, 140, 0.7, 'rgba(247,205,180,0.75)');
  cloud(84, 168, 0.6, 'rgba(240,200,190,0.7)');

  // Gulls: five on the left, four on the right.
  const gull = (x, y, s) => {
    c.beginPath();
    c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
    c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
    c.strokeStyle = '#33506b';
    c.lineWidth = 2.6 * s;
    c.stroke();
  };
  gull(196, 92, 1.0);
  gull(238, 78, 1.15);
  gull(282, 100, 0.9);
  gull(222, 118, 0.8);
  if (!alt('gulls')) gull(262, 66, 0.85);

  // Far headland and harbour houses, right.
  poly(c, [[398, 330], [470, 282], [600, 300], [600, 348], [398, 348]], '#5d7d94');
  poly(c, [[430, 330], [520, 292], [600, 312], [600, 348], [430, 348]], '#4c6a82');
  const houses = [[452, 300, '#e8dcc8', '#b23a48'], [492, 288, '#f2e4c9', '#7a4a2b'], [534, 298, '#e5d3b3', '#33506b'], [566, 290, '#efe0c4', '#8a5636']];
  for (const [hx, hy, wall, roof] of houses) {
    rect(c, hx, hy, 34, 34, wall);
    poly(c, [[hx - 4, hy], [hx + 17, hy - 16], [hx + 38, hy]], roof);
    rect(c, hx + 6, hy + 10, 8, 10, '#ffd98e');
    rect(c, hx + 20, hy + 10, 8, 10, '#5d7d94');
    rect(c, hx + 13, hy + 22, 9, 12, '#6d4a2f');
  }
  // The window difference sits on the third house.
  rect(c, 539, 307, 12, 14, alt('window') ? '#46617a' : '#ffe9a8');
  if (!alt('window')) glow(c, 545, 314, 24, 'rgba(255,220,140,0.5)');

  // Sea.
  rect(c, 0, 344, PANEL_W, 176, '#4d7fa3');
  const seaGrad = c.createLinearGradient(0, 344, 0, PANEL_H);
  seaGrad.addColorStop(0, '#8fb4cc');
  seaGrad.addColorStop(0.25, '#4d7fa3');
  seaGrad.addColorStop(1, '#2a5478');
  rect(c, 0, 344, PANEL_W, 176, seaGrad);
  // Sun path glitter.
  const rndGlit = seeded(123);
  for (let i = 0; i < 90; i++) {
    const y = 350 + rndGlit() * 162;
    const spread = 14 + (y - 344) * 0.55;
    const x = 512 + (rndGlit() - 0.5) * 2 * spread;
    const w = 6 + rndGlit() * 22;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 2.3));
    c.globalAlpha = 0.5 * tw;
    rect(c, x - w / 2, y, w, 2.2, '#ffd98e');
  }
  c.globalAlpha = 1;
  // Wavelets everywhere else.
  const rndWave = seeded(77);
  c.strokeStyle = 'rgba(230,244,255,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = rndWave() * PANEL_W;
    const y = 356 + rndWave() * 152;
    const w = 12 + rndWave() * 26;
    c.beginPath();
    c.arc(x, y, w / 2, Math.PI * 1.08, Math.PI * 1.55);
    c.stroke();
  }

  // Lighthouse on its rocks, left. The lamp is the difference.
  poly(c, [[28, 392], [70, 352], [128, 352], [168, 392], [150, 412], [44, 412]], '#4a4a58');
  poly(c, [[52, 392], [86, 362], [122, 366], [142, 392]], '#5d5d6e');
  for (let i = 0; i < 6; i++) {
    const y = 332 - i * 34;
    const wTop = 34 - i * 3;
    const wBot = 37 - i * 3;
    poly(c, [[96 - wBot / 2, y + 34], [96 - wTop / 2, y], [96 + wTop / 2, y], [96 + wBot / 2, y + 34]], i % 2 ? '#f2ede2' : '#c63d4e');
  }
  rect(c, 88, 300, 16, 22, '#33506b');
  rect(c, 91, 304, 10, 12, '#ffd98e');
  rect(c, 74, 158, 44, 8, '#33506b');
  rr(c, 80, 124, 32, 36, 4, '#2b3f55');
  if (!alt('lamp')) {
    glow(c, 96, 142, 58, 'rgba(255,225,150,0.75)');
    circle(c, 96, 142, 12, '#ffeeb0');
    poly(c, [[108, 132], [268, 96], [268, 168], [108, 154]], 'rgba(255,236,170,0.20)');
  } else {
    circle(c, 96, 142, 12, '#54687c');
    circle(c, 92, 138, 4, 'rgba(255,255,255,0.35)');
  }
  poly(c, [[76, 126], [96, 104], [116, 126]], '#c63d4e');
  circle(c, 96, 102, 4, '#33506b');
  // Keeper's cottage.
  rect(c, 128, 330, 52, 36, '#f2e4c9');
  poly(c, [[122, 332], [154, 310], [186, 332]], '#7a4a2b');
  rect(c, 140, 342, 12, 14, '#ffd98e');
  rect(c, 160, 344, 11, 22, '#6d4a2f');

  // Big sailboat centre. Sail colour and mast flag are differences.
  const bob = Math.sin(t * 1.1) * 2.2;
  line(c, 330, 196 + bob, 330, 372 + bob, '#5d4030', 5);
  poly(c, [[338, 214 + bob], [338, 356 + bob], [414, 356 + bob]], alt('sail') ? '#2a9d8f' : '#f6ead2');
  poly(c, [[322, 228 + bob], [322, 356 + bob], [262, 356 + bob]], '#e8d9bd');
  line(c, 338, 262 + bob, 392, 356 + bob, 'rgba(120,90,60,0.5)', 2);
  line(c, 322, 282 + bob, 284, 356 + bob, 'rgba(120,90,60,0.5)', 2);
  poly(c, [[330, 196 + bob], [362, 204 + bob], [330, 214 + bob]], alt('flag') ? '#4361ee' : '#e63946');
  poly(c, [[252, 372 + bob], [424, 372 + bob], [398, 402 + bob], [278, 402 + bob]], '#7a4a2b');
  rect(c, 252, 364 + bob, 172, 10, '#96683f');
  for (let i = 0; i < 4; i++) circle(c, 292 + i * 32, 386 + bob, 6.5, '#ffd98e');
  person(c, 352, 372 + bob, 0.72, '#c63d4e', '#e8b48c', '#f2e4c9');
  ellipse(c, 338, 410, 96, 8, 'rgba(20,50,80,0.35)');
  // Small distant sail, left of centre.
  poly(c, [[196, 322], [196, 272], [224, 322]], '#f2ede2');
  poly(c, [[190, 322], [190, 284], [168, 322]], '#e8d9bd');
  poly(c, [[160, 326], [232, 326], [220, 340], [172, 340]], '#5d4030');
  line(c, 196, 268, 196, 326, '#5d4030', 3);

  // Little rowboat right — present or gone.
  if (!alt('boat')) {
    poly(c, [[428, 392], [528, 392], [508, 416], [448, 416]], '#2a7d8f');
    rect(c, 428, 384, 100, 10, '#3596ab');
    rect(c, 458, 392, 40, 6, '#e8d9bd');
    line(c, 500, 388, 540, 362, '#8a6a44', 4);
    ellipse(c, 478, 424, 58, 6, 'rgba(20,50,80,0.35)');
    circle(c, 446, 388, 7, '#e63946');
  } else {
    ellipse(c, 478, 406, 46, 5, 'rgba(230,244,255,0.30)');
  }

  // Foreground dock, bottom-left to centre.
  poly(c, [[0, 520], [0, 448], [300, 428], [330, 520]], '#6d4a2f');
  for (let i = 0; i < 6; i++) {
    line(c, 6, 462 + i * 11, 306 - i * 4, 442 + i * 11, 'rgba(40,24,12,0.45)', 2.4);
  }
  for (const px of [36, 150, 262]) {
    rect(c, px, 430, 14, 62, '#54381f');
    ellipse(c, px + 7, 430, 9, 4, '#75502f');
  }
  // Barrels; the middle one recolours.
  const barrel = (x, y, col) => {
    rr(c, x - 17, y - 38, 34, 40, 9, col);
    rect(c, x - 17, y - 30, 34, 4, 'rgba(40,24,12,0.55)');
    rect(c, x - 17, y - 12, 34, 4, 'rgba(40,24,12,0.55)');
    ellipse(c, x, y - 38, 17, 5, 'rgba(255,240,220,0.35)');
  };
  barrel(112, 470, '#8a5636');
  barrel(152, 474, alt('barrel') ? '#2a9d8f' : '#a9713f');
  barrel(192, 470, '#75502f');
  // Crates, rope coil, lantern post, resting gull.
  rr(c, 216, 438, 40, 34, 3, '#96683f');
  line(c, 216, 455, 256, 455, '#6d4a2f', 3);
  c.beginPath();
  c.arc(70, 486, 17, 0, Math.PI * 2);
  c.strokeStyle = '#c9a86a';
  c.lineWidth = 5;
  c.stroke();
  c.beginPath();
  c.arc(70, 486, 9, 0, Math.PI * 2);
  c.stroke();
  line(c, 282, 448, 282, 392, '#33506b', 5);
  lantern(c, 282, 382, 12, '#ffd98e');
  ellipse(c, 238, 428, 12, 8, '#f2ede2');
  circle(c, 248, 420, 6, '#f2ede2');
  poly(c, [[253, 420], [262, 423], [253, 426]], '#f4a261');
  circle(c, 249, 419, 1.6, '#222');

  // Buoy bottom-right; its stripe pattern is the difference.
  const buoyBob = Math.sin(t * 1.6 + 2) * 2.4;
  ellipse(c, 392, 482 + buoyBob, 30, 6, 'rgba(20,50,80,0.4)');
  poly(c, [[368, 478 + buoyBob], [416, 478 + buoyBob], [404, 444 + buoyBob], [380, 444 + buoyBob]], alt('buoy') ? '#2a9d8f' : '#e63946');
  rect(c, 374, 458 + buoyBob, 36, 9, alt('buoy') ? '#ffd166' : '#f6ead2');
  rect(c, 388, 428 + buoyBob, 8, 18, '#33506b');
  circle(c, 392, 424 + buoyBob, 7, '#ffd98e');
  glow(c, 392, 424 + buoyBob, 24, 'rgba(255,220,140,0.45)');
}

// ---- scene 3: Temple Garden ------------------------------------------------

function paintGarden(c, alt, t) {
  skyGradient(c, [[0, '#a8d3e6'], [0.45, '#d9ecd9'], [0.75, '#f7e8c3']], 340);
  glow(c, 84, 70, 74, 'rgba(255,240,190,0.65)');
  circle(c, 84, 70, 27, '#ffedb5');
  const cloud = (x, y, s) => {
    ellipse(c, x, y, 46 * s, 13 * s, 'rgba(255,255,255,0.9)');
    ellipse(c, x - 30 * s, y + 5 * s, 30 * s, 10 * s, 'rgba(255,255,255,0.9)');
    ellipse(c, x + 32 * s, y + 5 * s, 34 * s, 11 * s, 'rgba(255,255,255,0.9)');
  };
  cloud(238, 58, 0.9);
  cloud(478, 44, 0.75);
  cloud(356, 112, 0.6);
  // Distant mountains with snow caps.
  poly(c, [[-10, 300], [110, 168], [230, 300]], '#7ba7bc');
  poly(c, [[86, 196], [110, 168], [136, 198], [122, 206], [110, 196], [98, 208]], '#ffffff');
  poly(c, [[150, 300], [300, 190], [450, 300]], '#6792ab');
  poly(c, [[274, 216], [300, 190], [328, 218], [314, 226], [300, 214], [288, 228]], '#ffffff');
  poly(c, [[380, 300], [510, 204], [620, 300]], '#7ba7bc');
  poly(c, [[488, 226], [510, 204], [534, 228], [520, 234], [510, 224], [500, 236]], '#ffffff');

  // Garden ground and pond.
  rect(c, 0, 292, PANEL_W, 228, '#7fae6d');
  const lawn = c.createLinearGradient(0, 292, 0, PANEL_H);
  lawn.addColorStop(0, '#93bd7c');
  lawn.addColorStop(1, '#5d8a52');
  rect(c, 0, 292, PANEL_W, 228, lawn);
  ellipse(c, 300, 486, 310, 62, '#6fa8b8');
  ellipse(c, 300, 480, 296, 54, '#84bcc9');
  const rndSpark = seeded(55);
  for (let i = 0; i < 34; i++) {
    const x = 40 + rndSpark() * 520;
    const y = 448 + rndSpark() * 58;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i * 1.9));
    c.globalAlpha = 0.4 * tw;
    rect(c, x, y, 10 + rndSpark() * 18, 2, '#eaf7ff');
  }
  c.globalAlpha = 1;
  // Lily pads and lotus.
  const pad = (x, y, r) => {
    c.beginPath();
    c.arc(x, y, r, 0.35, Math.PI * 2 - 0.35);
    c.lineTo(x, y);
    c.closePath();
    c.fillStyle = '#4e8a5a';
    c.fill();
  };
  pad(96, 472, 17);
  pad(168, 496, 13);
  pad(452, 500, 15);
  pad(540, 470, 12);
  for (const [lx, ly] of [[112, 464], [466, 492]]) {
    for (let i = -1; i <= 1; i++) ellipse(c, lx + i * 7, ly - Math.abs(i) * -2, 5.5, 9, '#ff9eb5', i * 0.5);
    circle(c, lx, ly - 3, 3.4, '#ffd166');
  }
  // Koi: three fish, the orange one can turn white-and-red.
  const koi = (x, y, ang, body, patch) => {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    ellipse(c, 0, 0, 21, 8.5, body);
    poly(c, [[-19, 0], [-32, -9], [-32, 9]], body);
    ellipse(c, 6, -2, 8, 4.6, patch);
    ellipse(c, -7, 3, 6, 3.6, patch);
    circle(c, 15, -3, 1.9, '#22303a');
    c.restore();
  };
  koi(268, 452, 0.25, alt('koi') ? '#f4f1e6' : '#f07f3c', alt('koi') ? '#d64550' : '#f6ead2');
  koi(356, 482, 2.7, '#f4f1e6', '#d64550');
  koi(150, 458, 0.9, '#3a3f4a', '#f6ead2');

  // Pagoda, left. The finial ornament is the difference.
  const px = 118;
  rect(c, px - 46, 300, 92, 40, '#8a6a4a');
  rect(c, px - 14, 308, 28, 32, '#5d4030');
  for (let i = 0; i < 3; i++) {
    const y = 300 - i * 56;
    const w = 84 - i * 16;
    rect(c, px - w / 2 + 8, y - 38, w - 16, 38, i % 2 ? '#f2e4c9' : '#e8d3ae');
    rect(c, px - 9, y - 30, 18, 20, '#ffd98e');
    poly(c, [[px - w / 2 - 12, y - 36], [px, y - 62], [px + w / 2 + 12, y - 36], [px + w / 2 - 2, y - 30], [px - w / 2 + 2, y - 30]], '#8a3b3b');
    poly(c, [[px - w / 2 - 12, y - 36], [px, y - 62], [px + w / 2 + 12, y - 36]], '#a34a44');
    circle(c, px - w / 2 - 10, y - 32, 3.4, '#d9a441');
    circle(c, px + w / 2 + 10, y - 32, 3.4, '#d9a441');
  }
  line(c, px, 116, px, 92, '#5d4030', 4);
  if (!alt('ornament')) {
    circle(c, px, 84, 9, '#d9a441');
    circle(c, px, 84, 4.4, '#f4d98c');
  } else {
    poly(c, [[px, 70], [px + 8, 88], [px, 98], [px - 8, 88]], '#2a9d8f');
  }
  // Stone steps and shrubs by the pagoda.
  for (let i = 0; i < 3; i++) rect(c, px - 34 + i * 6, 340 + i * 9, 68 - i * 12, 8, '#9aa39b');
  const shrub = (x, y, r, col = '#4e7d4a') => {
    circle(c, x, y, r, col);
    circle(c, x - r * 0.7, y + r * 0.3, r * 0.7, col);
    circle(c, x + r * 0.7, y + r * 0.3, r * 0.72, col);
    circle(c, x - r * 0.3, y - r * 0.4, r * 0.55, '#5d9157');
  };
  shrub(40, 348, 24);
  shrub(196, 356, 20);
  shrub(560, 352, 26);
  shrub(330, 372, 16, '#557f4e');

  // Torii gate centre-back; the banner mark is the difference.
  rect(c, 252, 176, 13, 118, '#b23a48');
  rect(c, 335, 176, 13, 118, '#b23a48');
  poly(c, [[228, 158], [300, 146], [372, 158], [364, 176], [236, 176]], '#8a2f3d');
  rect(c, 240, 196, 120, 11, '#9c3546');
  rect(c, 293, 176, 14, 20, '#8a2f3d');
  rr(c, 278, 122, 44, 34, 4, '#f6ead2');
  line(c, 300, 146, 300, 156, '#5d4030', 3);
  if (!alt('banner')) {
    circle(c, 300, 139, 10, '#d64550');
    circle(c, 300, 139, 4.4, '#f6ead2');
  } else {
    poly(c, [[300, 127], [310, 139], [300, 151], [290, 139]], '#2a7d8f');
    circle(c, 300, 139, 3.6, '#f6ead2');
  }
  // Gravel path from the gate to the pond.
  poly(c, [[272, 430], [328, 430], [344, 294], [256, 294]], '#ddd2b8');
  const rndGravel = seeded(19);
  for (let i = 0; i < 40; i++) {
    const u = rndGravel();
    const y = 300 + u * 124;
    const half = 40 + u * 22;
    circle(c, 300 + (rndGravel() - 0.5) * 2 * half * 0.8, y, 1.8 + rndGravel() * 2.2, rndGravel() > 0.5 ? '#c9bb9c' : '#efe6d0');
  }
  for (let i = 0; i < 4; i++) ellipse(c, 300 + (i % 2 ? 12 : -12), 320 + i * 30, 17, 7, '#a8a294');

  // Sakura tree, right. A blossom cluster can be missing.
  c.beginPath();
  c.moveTo(500, 392);
  c.quadraticCurveTo(488, 320, 470, 268);
  c.quadraticCurveTo(462, 240, 430, 214);
  c.strokeStyle = '#5d4030';
  c.lineWidth = 17;
  c.lineCap = 'round';
  c.stroke();
  c.beginPath();
  c.moveTo(482, 300);
  c.quadraticCurveTo(520, 262, 556, 248);
  c.lineWidth = 10;
  c.stroke();
  c.beginPath();
  c.moveTo(474, 276);
  c.quadraticCurveTo(492, 224, 492, 188);
  c.lineWidth = 9;
  c.stroke();
  const blossom = (x, y, r, col) => {
    const rnd = seeded(Math.floor(x * 3 + y));
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * r;
      circle(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, r * (0.30 + rnd() * 0.26), col);
    }
    circle(c, x, y, r * 0.52, col);
  };
  blossom(430, 196, 52, '#f2a7bb');
  blossom(556, 232, 46, '#f6b8c6');
  blossom(492, 168, 50, '#f9c9d4');
  if (!alt('blossom')) blossom(492, 118, 38, '#f2a7bb');
  else blossom(492, 118, 16, '#a8c69a');
  blossom(398, 248, 34, '#f6b8c6');
  // Falling petals.
  const rndPetal = seeded(88);
  for (let i = 0; i < 26; i++) {
    const x = 360 + rndPetal() * 230;
    const y = 150 + ((rndPetal() * 260 + t * 14) % 260);
    ellipse(c, x + Math.sin(t * 1.6 + i) * 5, y, 4.4, 2.8, 'rgba(249,201,212,0.9)', i);
  }
  // Hanging paper lanterns in the branches.
  lantern(c, 448, 258, 12, '#ff9e5e');
  lantern(c, 536, 286, 12, '#ffd166');

  // Stone lantern, centre-left; lit or dark.
  rect(c, 186, 356, 20, 34, '#8d948c');
  rect(c, 178, 348, 36, 9, '#7a8178');
  rr(c, 182, 318, 28, 30, 4, '#9aa39b');
  rr(c, 188, 324, 16, 18, 3, alt('lantern') ? '#4c554e' : '#ffe9a8');
  if (!alt('lantern')) glow(c, 196, 333, 40, 'rgba(255,220,140,0.55)');
  poly(c, [[174, 320], [196, 300], [218, 320]], '#7a8178');
  circle(c, 196, 298, 5, '#8d948c');
  shrub(158, 392, 15);
  shrub(238, 396, 13);

  // Red bridge over the pond's right arm; a railing post can vanish.
  c.beginPath();
  c.arc(402, 430, 96, Math.PI * 1.12, Math.PI * 1.88);
  c.strokeStyle = '#b23a48';
  c.lineWidth = 15;
  c.stroke();
  c.beginPath();
  c.arc(402, 430, 96, Math.PI * 1.12, Math.PI * 1.88);
  c.strokeStyle = '#d64550';
  c.lineWidth = 6;
  c.stroke();
  for (let i = 0; i <= 6; i++) {
    if (alt('bridge') && i === 3) continue;
    const a = Math.PI * (1.14 + i * 0.12);
    const x = 402 + Math.cos(a) * 96;
    const y = 430 + Math.sin(a) * 96;
    rect(c, x - 3.4, y - 30, 6.8, 30, '#8a2f3d');
    circle(c, x, y - 33, 4.6, '#d9a441');
  }
  c.beginPath();
  c.arc(402, 430, 96, Math.PI * 1.13, Math.PI * 1.87);
  c.strokeStyle = '#8a2f3d';
  c.lineWidth = 4;
  c.stroke();
  // The top rail sits above the posts: redraw as an offset arc.
  c.save();
  c.translate(0, -30);
  c.beginPath();
  c.arc(402, 430, 96, Math.PI * 1.13, Math.PI * 1.87);
  c.strokeStyle = '#a34a44';
  c.lineWidth = 5;
  c.stroke();
  c.restore();

  // Bamboo clump far left, pine far right.
  for (let i = 0; i < 5; i++) {
    const x = 14 + i * 11;
    line(c, x, 392, x + (i - 2) * 3, 238 + (i % 2) * 22, '#5d9157', 6);
    for (let j = 0; j < 4; j++) {
      const y = 268 + j * 34 + (i % 2) * 10;
      ellipse(c, x + 12, y, 13, 4, '#6fa864', -0.5);
      ellipse(c, x - 12, y + 8, 13, 4, '#5d9157', 0.5);
    }
  }
  line(c, 578, 398, 570, 318, '#5d4030', 10);
  ellipse(c, 566, 306, 44, 17, '#3f6d4e');
  ellipse(c, 584, 332, 38, 15, '#4e7d5a');
  ellipse(c, 552, 284, 32, 13, '#4e7d5a');

  // Butterfly; its wing colour is the difference.
  const bx = 392 + Math.sin(t * 1.8) * 7;
  const by = 238 + Math.cos(t * 2.3) * 5;
  const flap = 0.55 + Math.abs(Math.sin(t * 9)) * 0.45;
  const wing = alt('butterfly') ? '#39d0ff' : '#ff8c42';
  ellipse(c, bx - 11 * flap, by - 6, 12 * flap, 8, wing, -0.5);
  ellipse(c, bx + 11 * flap, by - 6, 12 * flap, 8, wing, 0.5);
  ellipse(c, bx - 9 * flap, by + 6, 9 * flap, 6.4, wing, 0.5);
  ellipse(c, bx + 9 * flap, by + 6, 9 * flap, 6.4, wing, -0.5);
  ellipse(c, bx, by, 3.2, 10, '#33302e');
  circle(c, bx, by - 11, 3.6, '#33302e');

  // Frog on its stone, bottom-right — or hopped away.
  ellipse(c, 500, 472, 34, 13, '#8d948c');
  ellipse(c, 500, 466, 28, 10, '#9aa39b');
  if (!alt('frog')) {
    ellipse(c, 500, 452, 16, 11, '#5da85e');
    circle(c, 490, 442, 6, '#5da85e');
    circle(c, 510, 442, 6, '#5da85e');
    circle(c, 490, 441, 2.8, '#ffffff');
    circle(c, 510, 441, 2.8, '#ffffff');
    circle(c, 490, 441, 1.5, '#22303a');
    circle(c, 510, 441, 1.5, '#22303a');
    ellipse(c, 500, 456, 9, 6, '#cfe8b8');
    c.beginPath();
    c.arc(500, 450, 7, 0.25, Math.PI - 0.25);
    c.strokeStyle = '#3f7d44';
    c.lineWidth = 2;
    c.stroke();
    ellipse(c, 482, 460, 8, 4.6, '#4e9452', 0.5);
    ellipse(c, 518, 460, 8, 4.6, '#4e9452', -0.5);
  }
  // Stepping stones and grass tufts.
  ellipse(c, 84, 428, 26, 9, '#a8a294');
  ellipse(c, 140, 442, 20, 8, '#9aa39b');
  const rndGrass = seeded(64);
  c.strokeStyle = '#4e7d4a';
  c.lineWidth = 2.2;
  for (let i = 0; i < 42; i++) {
    const x = rndGrass() * PANEL_W;
    const y = 356 + rndGrass() * 84;
    line(c, x, y, x - 3, y - 9 - rndGrass() * 6, '#4e7d4a', 2.2);
    line(c, x + 3, y, x + 6, y - 8 - rndGrass() * 6, '#5d9157', 2.2);
  }
}

const PAINTERS = [paintMarket, paintHarbor, paintGarden];

export function drawScene(c, levelIndex, altered, t) {
  const isAlt = (id) => altered && LEVELS[levelIndex].diffs.some((d) => d.id === id);
  PAINTERS[levelIndex](c, isAlt, t);
}
