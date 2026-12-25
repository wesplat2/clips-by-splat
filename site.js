{
// The videos. They stand still for people who asked for less motion or less data, and while they're off the screen.
const videos = [document.getElementById('games-video'), ...document.querySelectorAll('.play')], stop = document.getElementById('stop'), still = matchMedia('(prefers-reduced-motion:reduce)');
let wanted = !still.matches && !(navigator.connection && navigator.connection.saveData);
const seen = new Set();
const label = () => { stop.textContent = wanted ? 'Pause the videos' : 'Play the videos'; };
const update = () => { label(); for (const v of videos) if (wanted && seen.has(v)) v.play().catch(e => { if (e.name === 'NotAllowedError') { wanted = false; label(); } }); else v.pause(); };
stop.hidden = false;
stop.addEventListener('click', () => { wanted = !wanted; update(); });
still.addEventListener('change', () => { wanted = !still.matches; update(); });
const watch = new IntersectionObserver(list => { for (const e of list) seen[e.isIntersecting ? 'add' : 'delete'](e.target); update(); });
videos.forEach(v => watch.observe(v));
}
{
// The four tracks. Only a picture: there's no sound on this page.
const names = { game: 'game', discord: 'Discord', music: 'music', mic: 'microphone' }, ids = Object.keys(names), $ = id => document.getElementById(id);
const noise = (i, n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
const talks = { discord: [[.06, .2], [.42, .7], [.86, .97]], mic: [[.22, .33], [.72, .82]] };
const height = (id, t, i) => id === 'game' ? .16 + .3 * noise(i, 1) + (t > .55 && t < .68 ? .5 * noise(i, 5) : 0) : id === 'music' ? .22 + .45 * Math.abs(Math.sin(t * 34)) ** 4 + .15 * noise(i, 3) : talks[id].some(([a, b]) => t > a && t < b) ? .2 + .78 * noise(i, 2) : .04;
const draw = () => {
  for (const id of ids) {
    const c = $('v-' + id), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), on = $('m-' + id).checked;
    c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
    const g = c.getContext('2d'), n = Math.floor(r.width / 5); g.fillStyle = on ? '#f0f0f0' : '#484848';
    for (let i = 0; i < n; i++) { const h = Math.max(2 * d, Math.min(1, height(id, i / n, i)) * c.height); g.fillRect(i * 5 * d, (c.height - h) / 2, 3 * d, h); }
  }
  const on = ids.filter(id => $('m-' + id).checked).map(id => names[id]).join(', ').replace(/, ([^,]*)$/, ' and $1');
  $('mixed').textContent = on ? `In your clip: ${on}.` : 'In your clip: no sound at all.';
};
ids.forEach(id => $('m-' + id).addEventListener('change', draw));
addEventListener('resize', draw); draw();
}
