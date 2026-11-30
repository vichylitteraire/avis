'use strict';

const issuePages = 20;
const shelf = document.querySelector('#shelf');
const reader = document.querySelector('#lecture');
const stage = document.querySelector('.stage');
const book = document.querySelector('.book');
const position = document.querySelector('#position');
const previous = document.querySelector('#prev');
const next = document.querySelector('#next');
const minus = document.querySelector('#minus');
const plus = document.querySelector('#plus');
const reset = document.querySelector('#reset');
const fullscreen = document.querySelector('#fullscreen');
const wide = matchMedia('(min-width: 821px) and (min-height: 420px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const landscapePhone = matchMedia('(max-height: 500px) and (pointer: coarse)');
const cache = new Map();
const note = document.querySelector('#layla-note').content.firstElementChild.cloneNode(true);
note.querySelector('.note-open').addEventListener('click', () => {
  turn(1);
  stage.focus({ preventScroll: true });
});
let page = 0;
let zoom = 100;
let visible = [];
let gesture;

function isSpread() {
  return wide.matches && !landscapePhone.matches;
}

function pagesAt(number) {
  if (!isSpread() || number <= 1 || number === issuePages) return [number];
  const left = number - number % 2;
  return [left, left + 1];
}

function pageImage(number) {
  if (number === 0) return note;
  if (!cache.has(number)) {
    const image = new Image();
    image.className = 'sheet';
    image.src = 'page-' + String(number).padStart(2, '0') + '.jpg';
    image.alt = number === 1 ? 'Couverture du numéro 1' :
      number === issuePages ? 'Quatrième de couverture' : 'Page ' + number;
    cache.set(number, image);
  }
  return cache.get(number);
}

function resize() {
  if (reader.hidden) return;
  const padding = 2 * parseFloat(getComputedStyle(stage.firstElementChild).paddingTop);
  // Keep the same page size when moving between a cover and a spread.
  const fitWidth = (stage.clientWidth - padding) / (isSpread() ? 2 : 1);
  const fitHeight = (stage.clientHeight - padding) * 110 / 170;
  const width = Math.max(36, Math.floor(Math.min(fitWidth, fitHeight)));
  book.style.setProperty('--page-width', width * zoom / 100 + 'px');
}

function render(direction = 0) {
  const old = visible;
  visible = pagesAt(page);
  book.replaceChildren(...visible.map(pageImage));
  book.classList.toggle('spread', visible.length === 2);
  position.textContent = page === 0 ? 'Avant-propos' : visible.join('–') + ' / ' + issuePages;
  previous.disabled = page === 0;
  next.disabled = visible.at(-1) === issuePages;
  resize();
  if (direction && old.length && old[0] > 0 && page > 0 && !reduced.matches) {
    const leaf = document.createElement('div');
    leaf.className = 'turn ' + (direction > 0 ? 'forward' : 'backward');
    leaf.setAttribute('aria-hidden', 'true');
    leaf.append(
      pageImage(direction > 0 ? old.at(-1) : old[0]).cloneNode(),
      pageImage(direction > 0 ? visible[0] : visible.at(-1)).cloneNode()
    );
    leaf.addEventListener('animationend', () => leaf.remove(), { once: true });
    book.append(leaf);
  }
  for (const neighbor of [visible[0] - 1, visible.at(-1) + 1, visible.at(-1) + 2]) {
    if (neighbor >= 1 && neighbor <= issuePages) pageImage(neighbor);
  }
}

function turn(direction) {
  const target = direction < 0 ? visible[0] - 1 : visible.at(-1) + 1;
  if (target < 0 || target > issuePages) return;
  page = pagesAt(target)[0];
  render(direction);
  stage.scrollTo(0, 0);
  const focused = document.activeElement;
  if (focused === previous && previous.disabled) next.focus();
  if (focused === next && next.disabled) previous.focus();
}

function setZoom(value) {
  const centerX = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
  const centerY = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
  zoom = Math.min(300, Math.max(100, value));
  stage.classList.toggle("fit", zoom === 100);
  reset.textContent = zoom + ' %';
  minus.disabled = zoom === 100;
  plus.disabled = zoom === 300;
  resize();
  stage.scrollTo(
    centerX * stage.scrollWidth - stage.clientWidth / 2,
    centerY * stage.scrollHeight - stage.clientHeight / 2
  );
}

function syncRoute() {
  const reading = location.hash === '#lecture';
  if (reading === !reader.hidden) return;
  if (!reading && document.fullscreenElement === reader) {
    document.exitFullscreen().catch(() => {});
  }
  reader.hidden = !reading;
  shelf.hidden = reading;
  document.title = reading ? 'Lecture — Génération Pro N° 01' : 'GÉNÉRATION PRO — Le magazine de VAECF';
  if (reading) {
    render();
    setZoom(zoom);
    stage.focus({ preventScroll: true });
  } else {
    document.querySelector('#open-reader').focus({ preventScroll: true });
  }
}

function syncFullscreen() {
  const active = document.fullscreenElement === reader;
  const label = active ? 'Quitter le plein écran' : 'Plein écran';
  fullscreen.setAttribute('aria-label', label);
  fullscreen.setAttribute('aria-pressed', String(active));
  fullscreen.title = label;
}

previous.addEventListener('click', () => turn(-1));
next.addEventListener('click', () => turn(1));
minus.addEventListener('click', () => setZoom(zoom - 25));
plus.addEventListener('click', () => setZoom(zoom + 25));
reset.addEventListener('click', () => setZoom(100));
fullscreen.hidden = !document.fullscreenEnabled || !reader.requestFullscreen;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await reader.requestFullscreen();
  } catch {
    fullscreen.title = 'Plein écran indisponible dans ce navigateur';
  }
});
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', (event) => {
  if (reader.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape' && !document.fullscreenElement) location.hash = 'bibliotheque';
  if (zoom !== 100 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  turn(event.key === 'ArrowLeft' ? -1 : 1);
});
stage.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button') || zoom !== 100) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointercancel', (event) => {
  if (gesture?.id === event.pointerId) gesture = null;
});
stage.addEventListener('pointerup', (event) => {
  if (gesture?.id !== event.pointerId) return;
  const x = event.clientX - gesture.x;
  const y = event.clientY - gesture.y;
  gesture = null;
  if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.3) {
    turn(x < 0 ? 1 : -1);
    return;
  }
  if (Math.hypot(x, y) > 10) return;
  const bounds = book.getBoundingClientRect();
  if (event.clientY < bounds.top || event.clientY > bounds.bottom) return;
  const edge = Math.min(72, bounds.width * .2);
  if (event.clientX >= bounds.left - 12 && event.clientX <= bounds.left + edge) turn(-1);
  if (event.clientX <= bounds.right + 12 && event.clientX >= bounds.right - edge) turn(1);
});
stage.addEventListener('dragstart', (event) => event.preventDefault());
document.querySelector('.view-options').addEventListener('click', (event) => {
  if (event.target === fullscreen) event.currentTarget.open = false;
});

for (const media of [wide, landscapePhone]) {
  media.addEventListener('change', () => { if (!reader.hidden) render(); });
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('hashchange', syncRoute);
syncFullscreen();
syncRoute();
