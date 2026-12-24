// Canyon Run: the small desert game on this page. No pictures, only shapes.
// drive() moves the buggy one step, look() copies what a frame needs, paint() draws such a copy at any size.
// A clip is a list of those copies, so it can be watched and cut like a video.
const Run = (() => {
const TAU = Math.PI * 2, FPS = 30, STEP = 1 / 60, G = 520, TOP = 660, L = 7200;
const CANYONS = [[2400, 2900], [5700, 6060]], BUMPS = [[1000, 46], [3900, 58], [4700, 40], [6800, 40]];
const wrap = x => ((x % L) + L) % L;
const canyon = x => { const w = wrap(x); return CANYONS.find(([a, b]) => w > a && w < b); };

function ground(at) {
  const x = wrap(at);
  let y = 408 + 17 * Math.sin(x / L * TAU * 4) + 8 * Math.sin(x / L * TAU * 11 + 1);
  for (const [a] of CANYONS) if (x > a - 360 && x <= a) y -= 84 * ((x - a + 360) / 360) ** 2;
  for (const [b, h] of BUMPS) { const d = x - b; if (d > -260 && d <= 0) y -= h * ((d + 260) / 260) ** 2; else if (d > 0 && d < 150) y -= h * (1 - d / 150) ** 2; }
  return y;
}
const slope = x => Math.atan2(ground(x + 8) - ground(x - 8), 16);
const lip = x => canyon(x - 9) || canyon(x + 9);
const lean = x => lip(x) ? Math.atan2(ground(x - 2) - ground(x - 18), 16) : slope(x);
const near = a => a - TAU * Math.round(a / TAU);

const start = x => ({ x, y: ground(x), v: 420, vx: 0, vy: 0, a: slope(x), w: 0, air: false, turn: 0, spin: 0, dead: 0, deep: false, since: 9, at: x, hard: 0, word: '', wordFor: 0 });

function drive(s, keys, dt = STEP) {
  s.since += dt; s.wordFor = Math.max(0, s.wordFor - dt);
  if (s.dead) {
    s.dead += dt;
    if (s.deep) { s.vy += G * 1.6 * dt; s.y = Math.min(760, s.y + s.vy * dt); s.a += s.w * dt; }
    else { s.v *= 1 - 3 * dt; s.x += s.v * dt; s.y = ground(s.x); s.a += (s.v / 60) * dt; }
    if (s.dead > 1.7) {
      const c = canyon(s.x), x = c ? s.x - wrap(s.x) + c[1] + 90 : s.x;
      const flips = s.flips; Object.assign(s, start(x), { v: 160, flips });
    }
    return;
  }
  if (!s.air) {
    const a = lean(s.x);
    s.v += ((keys.gas ? 430 : 0) - (keys.back ? 620 : 0) + G * Math.sin(a) * .7 - s.v * (keys.gas ? .32 : .55)) * dt;
    s.v = Math.max(0, Math.min(TOP, s.v));
    if (!keys.gas && s.v < 14 && Math.abs(a) < .25) s.v = 0;
    const vx = s.v * Math.cos(a), vy = s.v * Math.sin(a), x = s.x + vx * dt, fall = s.y + vy * dt;
    if (canyon(x) || ground(x) > fall + 1.2 && s.v > 180) Object.assign(s, { x, y: fall, air: true, vx, vy, turn: 0, w: Math.max(-1, Math.min(1, near(a - s.a))) });
    else { s.x = x; s.y = ground(x); s.a += near(lean(x) - s.a) * Math.min(1, 16 * dt); }
    s.spin += s.v * dt / 21;
    return;
  }
  // Leaning back turns it over. Otherwise it levels itself out, so holding the gas is enough to stay on the road.
  const want = keys.back ? -7.4 : Math.max(-4.5, Math.min(4.5, near(Math.atan2(s.vy, s.vx) * .8 - s.a) * 4));
  s.w += (want - s.w) * Math.min(1, 8 * dt);
  s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.w * dt; s.turn += s.w * dt; s.spin += s.vx * dt / 30;
  const c = canyon(s.x);
  if (c) {
    if (s.y > 440) Object.assign(s, { dead: dt, deep: true, vx: 0, w: 5, v: 0, word: 'Oops', wordFor: 1.6 });
    return;
  }
  const y = ground(s.x);
  if (s.y < y) return;
  // Came in below the far edge: that is the wall, not the ground.
  if (s.y > y + 34) { const far = CANYONS.find(([, b]) => Math.abs(wrap(s.x) - b) < 40); if (far) { Object.assign(s, { x: s.x - 40, dead: dt, deep: true, vx: 0, w: -4, v: 0, word: 'Oops', wordFor: 1.6 }); return; } }
  const a = slope(s.x), off = Math.abs(near(s.a - a)), hit = Math.max(0, s.vy * Math.cos(a) - s.vx * Math.sin(a));
  Object.assign(s, { y, air: false, since: 0, at: s.x, hard: Math.min(1, hit / 420), v: s.vx * Math.cos(a) + s.vy * Math.sin(a) });
  if (off > 1.15) { Object.assign(s, { dead: dt, deep: false, word: 'Crash', wordFor: 1.6, hard: 1 }); return; }
  s.a = a + near(s.a - a);
  const n = Math.round(Math.abs(s.turn) / TAU);
  if (n && Math.abs(s.turn) > 4.9) { s.flips = (s.flips || 0) + n; s.word = n > 1 ? 'Double backflip' : 'Backflip'; s.wordFor = 1.8; }
}

// Drives by itself until somebody takes over. Flips over the canyons when there is time for it.
function pilot(s) {
  if (s.dead) return {};
  if (!s.air) return { gas: true };
  const c = CANYONS.some(([a, b]) => wrap(s.x) > a - 5 && wrap(s.x) < b);
  return { back: c && (s.turn < -.5 || s.vy < -80) && s.turn > -4.4 };
}

const look = s => ({ x: s.x, y: s.y, a: s.a, spin: s.spin, v: s.air ? Math.hypot(s.vx, s.vy) : Math.abs(s.v), air: s.air, dead: s.dead, deep: s.deep, since: s.since, at: s.at, hard: s.hard, word: s.wordFor > 0 ? s.word : '' });

// ---- Drawing. Flat colours only.
const SKY = '#f5c83c', EARTH = '#4a171d';
function mesas(c, W, shift, period, base, list, light, dark) {
  for (let o = -(shift % period) - period; o < W; o += period) for (const [x, w, h] of list) {
    const a = o + x, t = base - h;
    if (a > W + 20 || a + w < -20) continue;
    c.fillStyle = light; c.beginPath(); c.moveTo(a, 540); c.lineTo(a + w * .1, t + h * .55); c.lineTo(a + w * .17, t + 6); c.lineTo(a + w * .24, t); c.lineTo(a + w * .8, t + 3); c.lineTo(a + w * .85, t + h * .5); c.lineTo(a + w, 540); c.fill();
    c.fillStyle = dark; c.beginPath(); c.moveTo(a + w * .56, t + 1); c.lineTo(a + w * .5, t + h * .3); c.lineTo(a + w * .6, t + h * .55); c.lineTo(a + w * .52, 540); c.lineTo(a + w, 540); c.lineTo(a + w * .85, t + h * .5); c.lineTo(a + w * .8, t + 3); c.fill();
    c.fillRect(a + w * .13, t + h * .34, w * .24, 5); c.fillRect(a + w * .1, t + h * .46, w * .16, 5);
  }
}

function buggy(c, spin, broken) {
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#1d1a22'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-40, -34); c.lineTo(-22, -70); c.lineTo(14, -70); c.lineTo(36, -38); c.moveTo(-22, -70); c.lineTo(-8, -36); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(-42, -36); c.lineTo(-58, -92); c.stroke();
  c.fillStyle = '#f04e37'; c.beginPath(); c.moveTo(-58, -92); c.lineTo(-84, -84); c.lineTo(-55, -78); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(2, -50, 11, 0, TAU); c.fill(); c.fillStyle = '#1d1a22'; c.fillRect(4, -54, 10, 6);
  c.fillStyle = '#1f55d6'; c.beginPath(); c.moveTo(-62, -38); c.lineTo(28, -40); c.quadraticCurveTo(60, -36, 70, -20); c.lineTo(64, -12); c.lineTo(-54, -12); c.fill();
  c.fillStyle = '#153a99'; c.beginPath(); c.moveTo(-58, -22); c.lineTo(69, -20); c.lineTo(64, -12); c.lineTo(-54, -12); c.fill();
  c.fillStyle = '#8fc0ff'; c.fillRect(-60, -38, 88, 3); c.fillStyle = '#fff'; c.fillRect(-20, -34, 24, 12);
  wheel(c, -38, -19, spin); if (!broken) wheel(c, 42, -19, spin);
}
function wheel(c, x, y, spin) {
  c.save(); c.translate(x, y); c.rotate(spin);
  c.fillStyle = '#1d1a22'; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill();
  c.strokeStyle = '#4a4552'; c.lineWidth = 4; c.setLineDash([5, 6]); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#d9d4cc'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill();
  c.fillStyle = '#1d1a22'; c.fillRect(-8, -1.5, 16, 3); c.fillRect(-1.5, -8, 3, 16);
  c.restore();
}

function paint(c, s, box, hud = true) {
  const k = box.h / 540, W = box.w / k, view = s.x - W * .34;
  c.save(); c.setTransform(k, 0, 0, k, box.x, box.y); c.beginPath(); c.rect(0, 0, W, 540); c.clip();
  c.fillStyle = SKY; c.fillRect(0, 0, W, 540);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(W * .74, 150, 50, 0, TAU); c.fill();
  c.fillStyle = '#fbdf83';
  for (const [a, b, w] of [[.12, 96, 150], [.18, 82, 90], [.5, 60, 130], [.9, 210, 150]]) { c.beginPath(); c.ellipse(W * a, b, w / 2, 9, 0, 0, TAU); c.fill(); }
  mesas(c, W, wrap(view) * .2, 1440, 410, [[-40, 250, 120], [300, 150, 180], [560, 300, 100], [980, 150, 150], [1190, 210, 90]], '#eda83a', '#df8f31');
  mesas(c, W, wrap(view) * .4, 2880, 440, [[60, 330, 170], [620, 210, 240], [1080, 420, 140], [1760, 260, 210], [2300, 360, 130]], '#dc6a30', '#b04627');

  // The floor of the canyons, then the ground with holes in it.
  c.fillStyle = '#7e2d2b'; c.fillRect(0, 486, W, 60);
  const from = Math.floor(view / 10) * 10, line = [];
  const flush = () => {
    if (line.length < 2) { line.length = 0; return; }
    const a = line[0][0], z = line[line.length - 1][0];
    c.fillStyle = '#6b2420'; c.beginPath(); c.moveTo(a, 560); for (const p of line) c.lineTo(...p); c.lineTo(z, 560); c.fill();
    c.fillStyle = EARTH; c.beginPath(); c.moveTo(a, 560); for (const [x, y] of line) c.lineTo(x, y + 58 + 8 * Math.sin((x + view) / 37)); c.lineTo(z, 560); c.fill();
    c.strokeStyle = '#f59a4a'; c.lineWidth = 12; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); for (const [x, y] of line) c.lineTo(x, y + 5); c.stroke();
    line.length = 0;
  };
  for (let g = from - 10; g < view + W + 20; g += 10) { if (canyon(g)) flush(); else line.push([g - view, ground(g)]); }
  flush();
  c.fillStyle = EARTH; c.fillRect(0, 528, W, 14);

  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [at, h] of [[300, 70], [1420, 84], [1820, 60], [3240, 78], [4330, 56], [5150, 88], [6420, 66]]) {
    const a = wrap(at - view + 80) - 80; if (a > W + 40) continue;
    const b = ground(at) + 4;
    for (const [colour, off, w] of [['#1f5a4a', 0, 17], ['#3b8a62', -3, 8]]) {
      c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(a + off, b); c.lineTo(a + off, b - h);
      c.moveTo(a + off, b - h * .35); c.lineTo(a + off - 22, b - h * .42); c.lineTo(a + off - 22, b - h * .72);
      c.moveTo(a + off, b - h * .5); c.lineTo(a + off + 20, b - h * .56); c.lineTo(a + off + 20, b - h * .85); c.stroke();
    }
  }

  c.fillStyle = '#ffe0a3';
  if (!s.air && !s.dead && s.v > 60) for (let i = 1; i < 12; i++) {
    const at = s.x - 40 - i * s.v / 24; if (canyon(at) || at < s.at - 30 && s.since < 1.2) continue;
    c.globalAlpha = .8 * (1 - i / 12); c.beginPath(); c.arc(at - view, ground(at) - 6 - i * 1.6 - 4 * Math.sin(i * 9), 5 + i * 1.6, 0, TAU); c.fill();
  }
  if (s.since < .7 && s.hard > .12) for (let i = 0; i < 16; i++) {
    const a = Math.PI * (1 + i / 15), r = 190 * s.hard * Math.sqrt(s.since) * (.6 + (i * 7 % 5) / 8);
    c.globalAlpha = .85 * (1 - s.since / .7); c.beginPath(); c.arc(s.at - view + Math.cos(a) * r, ground(s.at) - 4 + Math.sin(a) * r * .5, 9 + 18 * s.since, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;

  // It turns around its middle, not around its wheels.
  c.save(); c.translate(s.x - view, s.y);
  const lift = s.air || s.dead ? 34 : 0;
  c.translate(0, -lift); c.rotate(s.a); c.translate(0, lift); buggy(c, s.spin, s.dead && !s.deep); c.restore();
  if (s.dead && !s.deep) { const x = s.at + 60 + 230 * Math.min(1.4, s.dead); if (!canyon(x)) wheel(c, x - view, ground(x) - 21 - 60 * Math.abs(Math.sin(s.dead * 5)) * Math.max(0, 1 - s.dead), s.dead * 9); }

  if (hud) {
    const say = (text, x, y, size, align) => { c.font = `700 ${size}px Bahnschrift,"DIN Alternate","Roboto Condensed",sans-serif`; c.textAlign = align; c.strokeStyle = '#2a0f10'; c.lineWidth = size / 5; c.strokeText(text, x, y); c.fillStyle = '#fff'; c.fillText(text, x, y); };
    say(`${Math.round(s.v / 5)} km/h`, W - 26, 512, 32, 'right');
    if (s.word) say(s.word, Math.min(W * .34, W / 2), 196, 60, 'center');
  }
  c.restore();
}

return { FPS, STEP, SKY, EARTH, start, drive, pilot, look, paint, wheel };
})();
