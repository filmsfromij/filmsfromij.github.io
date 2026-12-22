const player = document.getElementById('player');
const video = player.querySelector('video');
const reel = document.querySelector('.reel video, .hero video') || document.createElement('video');

const still = player.querySelector('.still');

document.querySelectorAll('[data-src]').forEach((tile) => {
  tile.addEventListener('click', () => {
    reel.pause();
    player.classList.remove('photo-mode');
    video.src = tile.dataset.src;
    video.setAttribute('aria-label', tile.dataset.title);
    player.showModal();
    video.play().catch(() => {});
  });
});

player.querySelector('.close').addEventListener('click', () => player.close());

// Click on the black area around the video closes it.
player.addEventListener('click', (e) => {
  if (e.target === player) player.close();
});

// Runs for Esc as well as the Close button.
player.addEventListener('close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
  still.removeAttribute('src');
  player.classList.remove('photo-mode');
});

// Photo gallery: filters, and the viewer with previous / next.
const photos = [...document.querySelectorAll('.ph')];
let shown = photos, current = 0;

document.querySelectorAll('.filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const f = btn.dataset.filter;
    photos.forEach((ph) => { ph.hidden = f !== 'all' && ph.dataset.cat !== f; });
    shown = photos.filter((ph) => !ph.hidden);
  });
});

const showPhoto = (i) => {
  current = (i + shown.length) % shown.length;
  const ph = shown[current];
  still.src = ph.dataset.full;
  still.alt = ph.querySelector('img').alt;
};

photos.forEach((ph) => {
  ph.addEventListener('click', () => {
    reel.pause();
    player.classList.add('photo-mode');
    shown = photos.filter((x) => !x.hidden);
    showPhoto(shown.indexOf(ph));
    player.showModal();
  });
});

// Featured photos open the same viewer, stepping through that photo's gallery category.
document.querySelectorAll('.feat').forEach((btn) => {
  const ph = photos.find((x) => x.dataset.full === btn.dataset.photo);
  if (!ph) return;
  btn.addEventListener('click', () => {
    reel.pause();
    player.classList.add('photo-mode');
    shown = photos.filter((x) => x.dataset.cat === ph.dataset.cat);
    showPhoto(shown.indexOf(ph));
    player.showModal();
  });
});

player.querySelector('.prev').addEventListener('click', () => showPhoto(current - 1));
player.querySelector('.next').addEventListener('click', () => showPhoto(current + 1));
player.addEventListener('keydown', (e) => {
  if (!player.classList.contains('photo-mode')) return;
  if (e.key === 'ArrowLeft') showPhoto(current - 1);
  if (e.key === 'ArrowRight') showPhoto(current + 1);
});

// Resume a background hero loop after the popup closes.
player.addEventListener('close', () => { const h = document.querySelector('.hero video'); if (h) h.play().catch(() => {}); });

// Background loop skips the showreel's title card (0-4s) and the black tail.
// The video stays hidden (poster image shows) until it is past the title card.
const hero = document.querySelector('.hero video');
if (hero && matchMedia('(prefers-reduced-motion: reduce)').matches) {
  hero.removeAttribute('autoplay');
  hero.pause(); // the still poster image stays instead
} else if (hero) {
  const START = 4, END = 86.5;
  const toStart = () => { if (hero.currentTime < START) hero.currentTime = START; };
  hero.addEventListener('loadedmetadata', toStart);
  if (hero.readyState >= 1) toStart();
  hero.addEventListener('timeupdate', () => {
    if (hero.currentTime >= END) { hero.currentTime = START; return; }
    if (hero.currentTime >= START - 0.05) hero.classList.add('ready'); else toStart();
  });
  hero.addEventListener('ended', () => { hero.currentTime = START; hero.play().catch(() => {}); });
}

// Header gets a solid background once the hero has scrolled away.
const header = document.querySelector('.top');
const heroEl = document.querySelector('.hero');
if (header && heroEl) {
  const update = () => header.classList.toggle('solid', heroEl.getBoundingClientRect().bottom < header.offsetHeight + 40);
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

// Moving tiles: every film tile plays a short silent preview (NAME-loop.mp4) while it is on screen.
// The cover image stays underneath, so a tile is never empty if its preview is slow or missing.
const saveData = navigator.connection && navigator.connection.saveData;
if (!saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.tile[data-loop]').forEach((tile) => {
    const v = document.createElement('video');
    v.className = 'loop over';
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.dataset.lazy = tile.dataset.loop;
    v.addEventListener('playing', () => v.classList.add('on'));
    v.addEventListener('error', () => v.remove());
    tile.querySelector('img').after(v);
  });
  const loops = [...document.querySelectorAll('video.loop')];
  const visible = new Set();
  const refresh = () => loops.forEach((v) => {
    if (visible.has(v) && !player.open) {
      if (v.dataset.lazy) { v.src = v.dataset.lazy; delete v.dataset.lazy; }
      v.play().catch(() => {});
    } else v.pause();
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    refresh();
  }, { threshold: 0.25 });
  loops.forEach((v) => io.observe(v));
  new MutationObserver(refresh).observe(player, { attributes: true, attributeFilter: ['open'] });
}
