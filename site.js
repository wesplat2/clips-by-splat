{
// The video behind the title. It stands still for people who asked for less motion or less data.
const video = document.getElementById('games-video'), stop = document.getElementById('stop'), still = matchMedia('(prefers-reduced-motion:reduce)');
let wanted = !still.matches && !(navigator.connection && navigator.connection.saveData), seen = true;
const label = () => { stop.textContent = wanted ? 'Pause the video' : 'Play the video'; };
const update = () => { label(); if (wanted && seen) video.play().catch(() => { wanted = false; label(); }); else video.pause(); };
stop.hidden = false;
stop.addEventListener('click', () => { wanted = !wanted; update(); });
still.addEventListener('change', () => { wanted = !still.matches; update(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(video);
}
