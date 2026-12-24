{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)');
const { FPS, STEP } = Run, LENGTH = 30, KEEP = LENGTH * FPS;
const fit = c => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c.getContext('2d'); };
const whole = c => ({ x: 0, y: 0, w: c.width, h: c.height });

// ---- The game, and the last 30 seconds of it
const game = $('game'), film = $('film'), buggy = Run.start(0), keys = { gas: false, back: false };
const tape = [];
let count = 0, odd = false, you = false, idle = 0, paused = false, seen = true;
const step = held => {
  Run.drive(buggy, held); odd = !odd;
  if (odd) { tape.push(Run.look(buggy)); count++; if (tape.length > KEEP) tape.shift(); }
};
// It has been driving for 30 seconds before you came, so there is something to save.
for (let i = 0; i < (LENGTH + 5) * 60; i++) step(Run.pilot(buggy));

// Pencil line from the app, in a box of 100 by 100. The wobble is in pixels, so long boxes don't lean.
const pencil = [[5.5, 7], [24, 2.6], [61, 5.4], [96.4, 3.4], [99.2, 31], [95.6, 66], [97.6, 96.2], [68, 98.8], [37, 94.8], [2.6, 97], [.8, 66], [4.4, 33], [1.6, 1.8]];
const along = (v, size, d) => v < 8 ? v * d : v > 92 ? size - (100 - v) * d : v * size / 100;
function frame(c, w, h, d, part) {
  const p = pencil.map(([x, y]) => [along(x, w, d), along(y, h, d)]), all = 2.2 * (w + h);
  c.strokeStyle = Run.SKY; c.lineWidth = 5 * d; c.lineCap = c.lineJoin = 'round'; c.setLineDash([all * part, all]);
  c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length; i += 3) c.bezierCurveTo(...p[i], ...p[i + 1], ...p[i + 2]); c.stroke(); c.setLineDash([]);
}

let pictures = [], filmFor = '', kept = 9;
function drawFilm() {
  if (!film.clientHeight) return;
  const c = fit(film), W = film.width, H = film.height, d = H / film.clientHeight, edge = Math.round(H * .15), h = H - 2 * edge, w = Math.round(h * 16 / 9), every = KEEP * w / W;
  const picture = (state, at) => { const e = document.createElement('canvas'); e.width = w; e.height = h; Run.paint(e.getContext('2d'), state, { x: 0, y: 0, w, h }, false); pictures.push({ e, at }); };
  if (filmFor !== W + 'x' + H) { filmFor = W + 'x' + H; pictures = []; for (let i = 0; i < tape.length; i += every) picture(tape[Math.floor(i)], count - tape.length + i); }
  while (count - pictures[pictures.length - 1].at >= every) { const at = pictures[pictures.length - 1].at + every; picture(tape[Math.max(0, Math.min(tape.length - 1, Math.round(tape.length - 1 - (count - at))))], at); }
  while (pictures[0].at < count - KEEP - every) pictures.shift();
  c.fillStyle = '#1c0a0c'; c.fillRect(0, 0, W, H);
  for (const p of pictures) c.drawImage(p.e, W - (count - p.at) * W / KEEP + d, edge, w - 2 * d, h);
  c.fillStyle = Run.EARTH;
  const hole = 16 * d, off = (count * W / KEEP) % hole;
  for (let x = -off; x < W; x += hole) { c.fillRect(x, edge * .28, 8 * d, edge * .44); c.fillRect(x, H - edge * .72, 8 * d, edge * .44); }
  if (kept < 3) frame(c, W, H, d, Math.min(1, kept / .5));
}
const drawGame = () => game.clientHeight && Run.paint(fit(game), tape[tape.length - 1], whole(game));

// ---- Driving
const say = text => { $('said').textContent = text; };
const hold = (key, on) => {
  if (on && !you) { you = true; say('You’re driving. Lean back in the air for a backflip, and save it when it was worth it.'); }
  if (on && paused) pause(false);
  keys[key] = on; idle = 0; $(key).classList.toggle('on', on);
  wake();
};
const letGo = () => { for (const k in keys) if (keys[k]) hold(k, false); };
const KEYS = { ArrowRight: 'gas', KeyD: 'gas', ArrowLeft: 'back', KeyA: 'back' };
addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.key === 'F9') { e.preventDefault(); if (!editing()) save(); return; }
  const key = KEYS[e.code];
  if (!key || !seen || editing() || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('[role=slider],input')) return;
  e.preventDefault(); if (!e.repeat) hold(key, true);
});
addEventListener('keyup', e => { const key = KEYS[e.code]; if (key && keys[key]) hold(key, false); });
addEventListener('blur', letGo);
for (const key of ['gas', 'back']) {
  const b = $(key);
  b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); hold(key, true); });
  for (const up of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(up, () => { if (keys[key]) hold(key, false); });
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hold(key, true); } });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(key, false); } });
  // A screen reader only sends a click.
  b.addEventListener('click', e => { if (e.detail === 0) { hold(key, true); setTimeout(() => hold(key, false), 700); } });
}
const pause = on => { paused = on; $('pause').textContent = on ? 'Carry on' : 'Pause'; wake(); };
$('pause').addEventListener('click', () => pause(!paused));

// ---- The editor. It opens in the same window, where the game was.
const editing = () => !$('edit').hidden;
const view = $('view'), line = $('line'), frames = $('frames'), D = LENGTH;
const names = { game: 'the game', discord: 'Discord', music: 'music', mic: 'your microphone' }, tracks = Object.keys(names);
let clip = [], sound = {}, head = 0, playing = false, edit, past = [];
const fresh = () => ({ a: 0, b: D, parts: [{ from: 0, to: D, gone: false }] });
const part = t => edit.parts.find(p => t < p.to) || edit.parts[edit.parts.length - 1];
const stays = t => t >= edit.a && t < edit.b && !part(t).gone;
const total = () => edit.parts.reduce((sum, p) => sum + (p.gone ? 0 : Math.max(0, Math.min(p.to, edit.b) - Math.max(p.from, edit.a))), 0);
const two = n => String(n).padStart(2, '0');
const clock = t => `00:${two(Math.floor(t))}.${two(Math.floor(t % 1 * 100))}`;
const remember = () => { past.push(JSON.stringify(edit)); if (past.length > 50) past.shift(); };

const noise = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1);
// Made-up sound that fits the clip: the engine, somebody in Discord who saw that, and you.
function listen(states) {
  const events = states.reduce((list, s, i) => { if (s.word && !(states[i - 1] || s).word) list.push(i / FPS); return list; }, []);
  const talk = (t, spans) => spans.some(([a, b]) => t >= a && t < b);
  const them = [[1.2, 3.1], [11, 12.4], [21.5, 23], ...events.map(e => [e + .5, e + 2.6])], me = [[4, 5.2], [17, 18.6], ...events.map(e => [e + .1, e + 1.2])];
  return {
    game: t => { const s = states[Math.min(states.length - 1, Math.floor(t * FPS))]; return .12 + s.v / 660 * (.2 + .22 * noise(Math.floor(t * 9), 1)) + (s.since < 1 ? s.hard * .7 * Math.exp(-4 * s.since) : 0); },
    discord: t => talk(t, them) ? .2 + .75 * noise(Math.floor(t * 9), 2) : .03,
    music: t => .22 + .45 * Math.abs(Math.sin(t * Math.PI * 1.05)) ** 5 + .15 * noise(Math.floor(t * 9), 3),
    mic: t => talk(t, me) ? .2 + .65 * noise(Math.floor(t * 9), 4) : .03
  };
}

let sheet = null, sheetFor = '';
function drawLine() {
  const c = fit(frames), W = frames.width, H = frames.height, d = H / frames.clientHeight, n = Math.max(3, Math.round(W / (H * 16 / 9))), x = t => t / D * W;
  if (sheetFor !== W + 'x' + H) {
    sheetFor = W + 'x' + H; sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H;
    const g = sheet.getContext('2d'); for (let i = 0; i < n; i++) Run.paint(g, clip[Math.floor((i + .5) / n * (clip.length - 1))], { x: Math.round(i * W / n), y: 0, w: Math.ceil(W / n), h: H }, false);
  }
  c.clearRect(0, 0, W, H); c.drawImage(sheet, 0, 0);
  const here = part(head);
  for (const p of edit.parts) {
    if (p.gone) { c.fillStyle = 'rgba(20,20,20,.86)'; c.fillRect(x(p.from), 0, x(p.to) - x(p.from), H); c.strokeStyle = '#8d8d8d'; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(x(p.from) + 6 * d, H - 6 * d); c.lineTo(x(p.to) - 6 * d, 6 * d); c.stroke(); }
    if (p.from) { c.fillStyle = '#1a1a1a'; c.fillRect(x(p.from) - 2 * d, 0, 4 * d, H); }
  }
  c.fillStyle = 'rgba(20,20,20,.82)'; c.fillRect(0, 0, x(edit.a), H); c.fillRect(x(edit.b), 0, W, H);
  c.fillStyle = Run.SKY; c.fillRect(x(edit.a), 0, x(edit.b - edit.a), 4 * d); c.fillRect(x(edit.a), H - 4 * d, x(edit.b - edit.a), 4 * d);
  if (edit.parts.length > 1) { const a = Math.max(here.from, edit.a), b = Math.min(here.to, edit.b); c.strokeStyle = '#fff'; c.lineWidth = 2 * d; if (b > a) c.strokeRect(x(a) + 4 * d, 7 * d, x(b - a) - 8 * d, H - 14 * d); }
  for (const id of tracks) {
    const w = $('w-' + id), g = fit(w), k = 5 * d, on = $('t-' + id).checked; g.clearRect(0, 0, w.width, w.height);
    for (let i = 0; i < w.width; i += k) { const t = i / w.width * D, h = Math.max(2 * d, Math.min(1, sound[id](t)) * w.height); g.fillStyle = on && stays(t) ? '#f0f0f0' : '#484848'; g.fillRect(i, (w.height - h) / 2, 3 * d, h); }
  }
}
function drawView() {
  Run.paint(fit(view), clip[Math.min(clip.length - 1, Math.floor(head * FPS))], whole(view));
  $('head').style.left = head / D * 100 + '%'; $('head').setAttribute('aria-valuenow', head.toFixed(1)); $('head').setAttribute('aria-valuetext', `${head.toFixed(1)} seconds${stays(head) ? '' : ', removed'}`); $('time').textContent = `${clock(head)} / ${clock(D)}`;
}
function show() {
  if (!editing()) return;
  for (const [id, t] of [['from', edit.a], ['to', edit.b]]) { $(id).style.left = t / D * 100 + '%'; $(id).setAttribute('aria-valuenow', t.toFixed(1)); $(id).setAttribute('aria-valuetext', t.toFixed(1) + ' seconds'); }
  $('remove').textContent = part(head).gone ? 'Put segment back' : 'Remove segment';
  $('remove').disabled = edit.parts.length < 2; $('undo').disabled = !past.length; $('keep').disabled = total() < .05;
  const long = total(), on = tracks.filter(id => $('t-' + id).checked), off = tracks.filter(id => !$('t-' + id).checked);
  const list = ids => ids.map(id => names[id]).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const text = long < .05 ? 'Nothing is left. Put a segment back.' : `Your copy: ${long.toFixed(1)} seconds, ${on.length ? 'with ' + list(on) : 'without sound'}.${off.length && on.length ? ` Left out: ${list(off)}.` : ''}${long < D - .05 || off.length ? ' The original stays as it was.' : ''}`;
  if ($('sum').textContent !== text) $('sum').textContent = text;
  drawLine(); drawView();
}
function open(states) {
  clip = states; sound = listen(states); edit = fresh(); past = []; sheetFor = ''; head = 0; playing = false; $('play').textContent = 'Play';
}
const play = on => { playing = on && total() > .05; if (playing && !next(head + .02)) head = 0; $('play').textContent = playing ? 'Stop' : 'Play'; wake(); };
const next = t => { while (t < D && !stays(t)) t += 1 / FPS; return t < D ? t : 0; };
$('play').addEventListener('click', () => play(!playing));
$('split').addEventListener('click', () => {
  const p = part(head); if (head - p.from < .3 || p.to - head < .3) return;
  remember(); edit.parts.splice(edit.parts.indexOf(p), 1, { from: p.from, to: head, gone: p.gone }, { from: head, to: p.to, gone: p.gone }); show();
});
$('remove').addEventListener('click', () => { remember(); const p = part(head); p.gone = !p.gone; show(); });
$('undo').addEventListener('click', () => { if (past.length) { edit = JSON.parse(past.pop()); show(); } });
for (const id of tracks) $('t-' + id).addEventListener('change', show);

const at = e => { const r = line.getBoundingClientRect(); return Math.max(0, Math.min(D, (e.clientX - r.left) / r.width * D)); };
const trim = (id, t) => { if (id === 'from') edit.a = Math.max(0, Math.min(t, edit.b - .5)); else edit.b = Math.min(D, Math.max(t, edit.a + .5)); head = Math.min(D - .01, id === 'from' ? edit.a : edit.b - .04); show(); };
let drag = null;
line.addEventListener('pointerdown', e => {
  if (e.button) return;
  const h = e.target.closest('button'); drag = h ? h.id : 'head'; if (h) { remember(); h.focus(); }
  line.setPointerCapture(e.pointerId); if (playing) play(false);
  if (!h) { head = Math.min(D - .01, at(e)); show(); }
});
line.addEventListener('pointermove', e => { if (!drag) return; if (drag === 'head') { head = Math.min(D - .01, at(e)); show(); } else trim(drag, at(e)); });
for (const up of ['pointerup', 'pointercancel']) line.addEventListener(up, () => { drag = null; });
for (const id of ['from', 'to']) $(id).addEventListener('keydown', e => {
  const by = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5, PageDown: -5, PageUp: 5, Home: -D, End: D }[e.key];
  if (by) { e.preventDefault(); if (!e.repeat) remember(); trim(id, (id === 'from' ? edit.a : edit.b) + by); }
});

$('head').addEventListener('keydown', e => {
  const by = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5, PageDown: -5, PageUp: 5, Home: -D, End: D }[e.key];
  if (by) { e.preventDefault(); if (playing) play(false); head = Math.max(0, Math.min(D - .01, head + by)); show(); }
});

$('keep').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = 'download'; a.textContent = 'Get the app';
  $('sum').replaceChildren(`In the app, this would now be a new video of ${total().toFixed(1)} seconds next to the original. This page can’t make videos. `, a, '.');
});

// ---- Saving
let noted = 0, saved = '';
const swap = on => {
  letGo(); if (!on) play(false);
  $('live').hidden = on; $('edit').hidden = !on; $('close').hidden = !on; $('state').hidden = on; $('name').textContent = on ? saved : 'Clips by Splat';
  if (on) show(); else { drawGame(); drawFilm(); }
  const box = $('app').getBoundingClientRect(); if (box.top < 0 || on && box.bottom > innerHeight) $('app').scrollIntoView();
  $(on ? 'play' : 'open').focus({ preventScroll: true }); wake();
};
$('open').addEventListener('click', () => swap(true)); $('close').addEventListener('click', () => swap(false));
function save() {
  const d = new Date(), name = `Canyon Run ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} · ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
  saved = name; open(tape.slice()); $('open').hidden = false; $('save').textContent = 'Save again'; $('save').classList.remove('yes'); kept = still.matches ? 1 : 0; drawFilm();
  // The note stays as long as it does in the app.
  const box = $('note').parentElement; box.classList.add('kept'); clearTimeout(noted); noted = setTimeout(() => { box.classList.remove('kept'); if (still.matches) { kept = 9; drawFilm(); } }, 2500);
  say(`Saved “${name}”. Open it to watch it, or to cut the boring part out.`); wake();
}
$('save').addEventListener('click', save);

// ---- One clock for both
let running = 0, before = 0, left = 0, hinted = false;
const moving = () => !paused && seen && !document.hidden && (!still.matches || you && (keys.gas || keys.back || buggy.v > 0 || buggy.air || buggy.dead));
function tick(time) {
  running = 0;
  const passed = before ? Math.min(.1, (time - before) / 1000) : 0; before = time;
  const go = moving();
  if (go) {
    left += passed; const was = count;
    while (left >= STEP) { left -= STEP; step(you ? keys : Run.pilot(buggy)); }
    if (you && !keys.gas && !keys.back) { idle += passed; if (idle > 20 && !still.matches) { you = false; say('It’s driving by itself again. Press something to take over.'); } }
    if (!you && !saved && !hinted && buggy.wordFor > 0 && /flip/.test(buggy.word)) { hinted = true; say('That was a backflip. Save it now and you still get it.'); }
    if (count !== was) { kept += passed; drawGame(); drawFilm(); }
  }
  if (playing && !document.hidden) { const t = next(head + passed); if (t < head) { head = next(0); playing = false; $('play').textContent = 'Play'; show(); } else { const old = part(head); head = t; if (part(head) !== old) show(); else drawView(); } }
  if (go || playing) running = requestAnimationFrame(tick); else before = 0;
}
function wake() { if (!running) { before = 0; running = requestAnimationFrame(tick); } }
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else letGo(); }).observe(game);
document.addEventListener('visibilitychange', wake); still.addEventListener('change', () => { $('pause').hidden = still.matches; hello(); wake(); });
const hello = () => { if (!you) say(still.matches ? 'It’s standing still because your device asks for less motion. Hold Drive to play. Lean back in the air for a backflip.' : 'It drives by itself until you press something. Lean back in the air for a backflip.'); };
hello(); $('pause').hidden = still.matches;
const redraw = () => { drawGame(); drawFilm(); sheetFor = ''; show(); };
new ResizeObserver(redraw).observe(document.body);
redraw(); wake();
}
