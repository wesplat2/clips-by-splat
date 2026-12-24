{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)');

// ---- The made-up game. scene(ctx, s) draws second s of a ten second lap, so any frame can be drawn again.
const LAP = 10, L = 4800, GAP = [2400, 3000], LAND = 3060, TAU = Math.PI * 2;
const wrap = x => ((x % L) + L) % L;
const ground = at => {
  const x = wrap(at);
  let y = 410 + 20 * Math.sin(x / L * TAU * 3) + 9 * Math.sin(x / L * TAU * 7 + 1);
  if (x > 2050 && x <= GAP[0]) y -= 80 * ((x - 2050) / 350) ** 2;
  return y;
};
const slope = x => Math.atan2(ground(x + 14) - ground(x - 14), 28);
const inGap = x => wrap(x) > GAP[0] && wrap(x) < GAP[1];

function mesas(c, shift, period, base, list, light, dark, edge) {
  for (let o = -shift % period - period; o < 960; o += period) for (const [x, w, h] of list) {
    const a = o + x, t = base - h;
    if (a > 980 || a + w < -20) continue;
    const shape = () => { c.beginPath(); c.moveTo(a, 540); c.lineTo(a + w * .1, t + h * .55); c.lineTo(a + w * .17, t + 6); c.quadraticCurveTo(a + w * .19, t, a + w * .26, t); c.lineTo(a + w * .8, t + 3); c.lineTo(a + w * .85, t + h * .5); c.lineTo(a + w, 540); c.closePath(); };
    c.fillStyle = light; shape(); c.fill();
    c.save(); shape(); c.clip();
    c.fillStyle = dark; c.beginPath(); c.moveTo(a + w * .56, t - 5); c.lineTo(a + w * .5, t + h * .3); c.lineTo(a + w * .6, t + h * .55); c.lineTo(a + w * .52, 540); c.lineTo(a + w, 540); c.lineTo(a + w, t - 5); c.fill();
    c.fillStyle = edge; c.fillRect(a, t, w * .56, 5); c.globalAlpha = .35; c.fillRect(a, t + h * .3, w, 4); c.fillRect(a, t + h * .42, w, 8);
    c.restore();
  }
}

function buggy(c, spin) {
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#1d1a22'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-40, -34); c.lineTo(-22, -70); c.lineTo(14, -70); c.lineTo(36, -38); c.moveTo(-22, -70); c.lineTo(-8, -36); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(-42, -36); c.lineTo(-58, -92); c.stroke();
  c.fillStyle = '#f04e37'; c.beginPath(); c.moveTo(-58, -92); c.lineTo(-84, -84); c.lineTo(-55, -78); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(2, -50, 11, 0, TAU); c.fill(); c.fillStyle = '#1d1a22'; c.fillRect(4, -54, 10, 6);
  c.fillStyle = '#1f55d6'; c.beginPath(); c.moveTo(-62, -38); c.lineTo(28, -40); c.quadraticCurveTo(60, -36, 70, -20); c.lineTo(64, -12); c.lineTo(-54, -12); c.closePath(); c.fill();
  c.fillStyle = '#153a99'; c.beginPath(); c.moveTo(-58, -22); c.lineTo(69, -20); c.lineTo(64, -12); c.lineTo(-54, -12); c.fill();
  c.fillStyle = '#8fc0ff'; c.fillRect(-60, -38, 88, 3);
  c.fillStyle = '#fff'; c.fillRect(-20, -34, 24, 12);
  for (const x of [-38, 42]) {
    c.save(); c.translate(x, -19); c.rotate(spin);
    c.fillStyle = '#1d1a22'; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill();
    c.strokeStyle = '#4a4552'; c.lineWidth = 4; c.setLineDash([5, 6]); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#d9d4cc'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill();
    c.fillStyle = '#1d1a22'; c.fillRect(-8, -1.5, 16, 3); c.fillRect(-1.5, -8, 3, 16);
    c.restore();
  }
}

function scene(c, s, hud = true) {
  const x = wrap(s / LAP * L), view = x - 350, k = c.canvas.width / 960;
  const fly = x > GAP[0] && x < LAND ? (x - GAP[0]) / (LAND - GAP[0]) : 0;
  c.setTransform(k, 0, 0, k, 0, 0);
  let paint = c.createLinearGradient(0, 0, 0, 400);
  paint.addColorStop(0, '#1f9fb5'); paint.addColorStop(1, '#ffe3a6');
  c.fillStyle = paint; c.fillRect(0, 0, 960, 540);
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(705, 128, 46, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)';
  for (const [a, b, w] of [[120, 92, 150], [190, 78, 90], [480, 62, 120], [850, 190, 130]]) { c.beginPath(); c.ellipse(a, b, w / 2, 9, 0, 0, TAU); c.fill(); }
  mesas(c, x * .2, 960, 400, [[-40, 250, 130], [260, 150, 190], [470, 300, 105], [790, 150, 160]], '#f3b27f', '#e2936a', '#fbd0a0');
  mesas(c, x * .4, 1920, 430, [[60, 330, 190], [560, 210, 250], [980, 420, 150], [1500, 260, 220]], '#de6a3e', '#b0442f', '#f59a5e');

  // Ground, with a hole where the canyon is.
  c.fillStyle = '#7e2d2b';
  const part = (from, to) => {
    const line = []; for (let g = from; g < to; g += 12) line.push([g - view, ground(g)]); line.push([to - view, ground(to)]);
    c.fillStyle = '#7e2d2b'; c.beginPath(); c.moveTo(from - view, 560); for (const p of line) c.lineTo(...p); c.lineTo(to - view, 560); c.fill();
    c.fillStyle = '#5e1f25'; c.beginPath(); c.moveTo(from - view, 560); for (const [a, b] of line) c.lineTo(a, b + 62 + 8 * Math.sin((a + view) / 37)); c.lineTo(to - view, 560); c.fill();
    c.strokeStyle = '#f0934c'; c.lineWidth = 13; c.lineCap = 'butt'; c.beginPath(); for (const [a, b] of line) c.lineTo(a, b + 5); c.stroke();
  };
  for (const lap of [-L, 0, L]) {
    const from = Math.max(GAP[1] + lap - L, view - 20), to = Math.min(GAP[0] + lap, view + 980);
    if (from < to) part(from, to);
  }
  const last = Math.max(GAP[1] + L, view - 20); if (last < view + 980) part(last, view + 980);

  c.lineCap = 'round';
  for (const [at, h] of [[300, 70], [820, 52], [1330, 84], [1820, 60], [3420, 78], [3900, 56], [4420, 88]]) for (const lap of [-L, 0, L]) {
    const a = at + lap - view; if (a < -60 || a > 1020) continue;
    const b = ground(at) + 4;
    for (const [colour, off, w] of [['#1f5a4a', 0, 17], ['#3b8a62', -3, 8]]) {
      c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(a + off, b); c.lineTo(a + off, b - h);
      c.moveTo(a + off, b - h * .35); c.lineTo(a + off - 22, b - h * .42); c.lineTo(a + off - 22, b - h * .72);
      c.moveTo(a + off, b - h * .5); c.lineTo(a + off + 20, b - h * .56); c.lineTo(a + off + 20, b - h * .85); c.stroke();
    }
  }

  // Dust follows the wheels and bursts where the buggy lands.
  c.fillStyle = '#ffd9a0';
  for (let i = 1; i < 13; i++) {
    const at = x - 40 - i * 21;
    if (at > GAP[0] - 40 && at < LAND - 60 || fly && at > GAP[0] - 60) continue;
    c.globalAlpha = .6 * (1 - i / 13); c.beginPath(); c.arc(at - view, ground(at) - 6 - i * 1.6 - 4 * Math.sin(i * 9), 6 + i * 1.7, 0, TAU); c.fill();
  }
  const since = (x - LAND) / 480;
  if (since >= 0 && since < .7) for (let i = 0; i < 16; i++) {
    const a = Math.PI * (1 + i / 15), r = 150 * Math.sqrt(since) * (.6 + (i * 7 % 5) / 8);
    c.globalAlpha = .75 * (1 - since / .7); c.beginPath(); c.arc(LAND - view + Math.cos(a) * r, ground(LAND) - 4 + Math.sin(a) * r * .5, 9 + 18 * since, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;

  c.save();
  if (fly) {
    const from = ground(GAP[0]), to = ground(LAND), a = slope(GAP[0] - 20), b = slope(LAND + 15) - TAU, ease = fly * fly * (3 - 2 * fly);
    c.translate(350, from + (to - from) * fly - 4 * 165 * fly * (1 - fly) - 36 * Math.sin(Math.PI * fly)); c.rotate(a + (b - a) * ease);
    c.translate(0, 36 * Math.sin(Math.PI * fly));
  } else { c.translate(350, ground(x) + 1); c.rotate(x > GAP[0] - 14 && x <= GAP[0] ? slope(GAP[0] - 20) : slope(x)); }
  buggy(c, x / 21); c.restore();

  if (!hud) return;
  const words = (text, a, b, size, align) => { c.font = `italic 800 ${size}px "Segoe UI",system-ui,sans-serif`; c.textAlign = align; c.lineJoin = 'round'; c.strokeStyle = '#3a1420'; c.lineWidth = size / 5; c.strokeText(text, a, b); c.fillStyle = '#fff'; c.fillText(text, a, b); };
  words(`${Math.round(128 + 14 * Math.sin(x / L * TAU * 2))} km/h`, 930, 508, 34, 'right');
  if (x > LAND && x < LAND + 900) words('Backflip +500', 480, 190, 58, 'center');
}

// ---- The last 30 seconds, as eight frames
const game = $('game').getContext('2d'), strip = $('strip'), STEP = .3, FRAMES = 8;
strip.innerHTML = Array.from({ length: FRAMES }, (_, i) => `<div><canvas width="384" height="216"></canvas><span>${i < FRAMES - 1 ? Math.round(30 - i * 30 / (FRAMES - 1)) + ' s ago' : 'Now'}</span></div>`).join('') + '<svg aria-hidden="true"><path pathLength="1"/></svg>';
const small = [...strip.querySelectorAll('canvas')].map(e => e.getContext('2d'));
const frames = end => small.forEach((c, i) => scene(c, end - (FRAMES - 1 - i) * STEP, false));

// PencilFrame from the app's Marks.xaml, drawn in a 100 by 100 box and stretched here so that the line keeps its width.
const pencil = [[5.5, 7], [24, 2.6], [61, 5.4], [96.4, 3.4], [99.2, 31], [95.6, 66], [97.6, 96.2], [68, 98.8], [37, 94.8], [2.6, 97], [.8, 66], [4.4, 33], [1.6, 1.8]];
// Near an edge, the wobble is in pixels, so a large frame doesn't lean into the pictures.
const along = (v, size) => (v < 8 ? v * 1.1 : v > 92 ? size - (100 - v) * 1.1 : v * size / 100).toFixed(1);
const fit = () => { const { width: w, height: h } = strip.querySelector('svg').getBoundingClientRect(); strip.querySelector('path').setAttribute('d', pencil.map(([x, y], i) => `${i ? i === 1 ? 'C' : '' : 'M'}${along(x, w)},${along(y, h)}`).join(' ')); };
const sized = new ResizeObserver(fit); sized.observe(strip);

let now = 6.9, shown = now, kept = 5, before = 0, seen = true, running = 0;
const draw = () => { scene(game, now); frames(shown); };
draw(); strip.classList.add('kept');

function tick(time) {
  running = 0;
  if (!seen || document.hidden || still.matches) { before = 0; return; }
  const passed = before ? (time - before) / 1000 : 0;
  if (!before || passed >= 1 / 32) {
    before = time; now += Math.min(passed, .1);
    scene(game, now);
    if (kept > 0) { kept -= passed; if (kept <= 0) { strip.classList.remove('kept'); $('saved').textContent = 'Clipping. Press Save clip whenever you like.'; } }
    else if (now - shown >= STEP) { shown = now; frames(shown); }
  }
  running = requestAnimationFrame(tick);
}
const wake = () => { if (!running) { before = 0; running = requestAnimationFrame(tick); } };
const watched = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); watched.observe($('game'));
document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);

let noted = 0;
function save() {
  if (still.matches) { now += .9; scene(game, now); }
  shown = now; frames(shown); kept = 6;
  strip.classList.remove('kept'); void strip.offsetWidth; strip.classList.add('kept');
  // As long as in the app.
  $('note').parentElement.classList.add('kept'); clearTimeout(noted); noted = setTimeout(() => $('note').parentElement.classList.remove('kept'), 2500);
  const d = new Date(), two = n => String(n).padStart(2, '0');
  $('saved').textContent = `Saved: Canyon Run ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}.mp4`;
}
$('save').addEventListener('click', save);
addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.key === 'F9') { e.preventDefault(); save(); } });

// ---- Sound
const N = 150, noise = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1);
const talk = (i, spans) => spans.some(([a, b]) => i >= a && i < b);
const tracks = [
  ['game', 'Game', true, i => .18 + .25 * noise(i, 1) + (i > 88 && i < 112 ? .55 * (1 - (i - 88) / 24) : 0)],
  ['discord', 'Discord', false, i => talk(i, [[8, 26], [40, 47], [84, 121], [134, 146]]) ? .25 + .7 * noise(i, 2) : .02],
  ['music', 'Music', true, i => .2 + .4 * Math.abs(Math.sin(i * TAU / 16)) ** 3 + .15 * noise(i, 3)],
  ['microphone', 'Microphone', true, i => talk(i, [[28, 38], [92, 108]]) ? .2 + .65 * noise(i, 4) : .02]
];
const wave = level => `<svg viewBox="0 0 ${N * 4} 100" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: N }, (_, i) => { const h = Math.max(2, Math.min(1, level(i)) * 96); return `<rect x="${i * 4}" y="${50 - h / 2}" width="2.6" height="${h}"/>`; }).join('')}</svg>`;
$('mixer').innerHTML = tracks.map(([id, name, on, level]) => `<label for="t-${id}"><input type="checkbox" role="switch" id="t-${id}" ${on ? 'checked' : ''}><span>${name}</span>${wave(level)}</label>`).join('') + '<div class="copy"><span>Your edited copy</span><div id="mix"></div></div>';
const mix = () => { const on = tracks.filter(([id]) => $('t-' + id).checked); $('mix').innerHTML = wave(i => Math.sqrt(on.reduce((sum, t) => sum + t[3](i) ** 2, 0))); };
$('mixer').addEventListener('change', mix); mix();

// ---- Checksum
$('copy').addEventListener('click', async () => {
  let done = true; try { await navigator.clipboard.writeText($('hash').textContent); } catch { done = false; getSelection().selectAllChildren($('hash')); }
  $('copy').textContent = done ? 'Copied' : 'Selected. Press Ctrl+C';
  setTimeout(() => $('copy').textContent = 'Copy checksum', 2500);
});
}
