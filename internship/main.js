const topics = [...document.querySelectorAll('.topic')];
topics.forEach((button) => {
  button.addEventListener('click', () => {
    for (const item of topics.filter(t=>t.dataset.dimension===button.dataset.dimension)) {
      item.setAttribute('aria-pressed',String(item===button));
    }
  });
});
const steps = [...document.querySelectorAll('.step-button')];
steps.forEach((button) => {
  button.addEventListener('click', () => {
    steps.forEach((step)=>step.setAttribute('aria-pressed',String(step===button)));
  });
});

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const waterImage = document.getElementById('tang-water-image');
const waterAnimation = waterImage.closest('a').href;
const waterStill = waterImage.src;
const waterToggle = document.querySelector('.gif-toggle');

function setWaterMotion(playing) {
  waterImage.src = playing ? waterAnimation : waterStill;
  waterToggle.textContent = playing ? '暂停动图' : '播放动图';
}

waterToggle.hidden = false;
setWaterMotion(!motion.matches);
waterToggle.addEventListener('click', () => setWaterMotion(waterImage.src === waterStill));

const video = document.getElementById('traffic-video');
if (!motion.matches && 'IntersectionObserver' in window) {
  const videoObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    videoObserver.disconnect();
    if (video.paused && !video.currentTime && !motion.matches) {
      video.play().catch(() => {});
    }
  }, { threshold: 0.6 });
  videoObserver.observe(video);
}
motion.addEventListener('change', (event) => {
  setWaterMotion(!event.matches);
  if (event.matches) video.pause();
});

const records = document.getElementById('record-list');
const recordRows = Array.from(records.rows);
document.getElementById('sort').addEventListener('change', ({ target }) => {
  const key = target.value;
  const byOriginalOrder = (a, b) => Number(a.dataset.order) - Number(b.dataset.order);
  const ordered = [...recordRows].sort((a, b) => {
    if (key === 'order') return byOriginalOrder(a, b);
    return Number(b.dataset[key]) - Number(a.dataset[key]) || byOriginalOrder(a, b);
  });
  records.append(...ordered);
});

const dialog = document.getElementById('art-dialog');
const dialogImage = document.getElementById('art-dialog-image');
const dialogVideo = document.getElementById('art-dialog-video');
const dialogTitle = document.getElementById('art-dialog-title');
const closeArt = document.getElementById('close-art');

function showArt(title) {
  dialogTitle.textContent = title;
  dialog.showModal();
  closeArt.focus({ preventScroll: true });
}

for (const link of document.querySelectorAll('[data-art]')) {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    dialogImage.src = link.dataset.art || link.href;
    dialogImage.alt = link.querySelector('img').alt;
    const caption = link.closest('figure').querySelector('figcaption');
    showArt((caption.querySelector('strong') || caption).textContent);
  });
}
for (const film of document.querySelectorAll('.film-frame video')) {
  const title = film.closest('figure').querySelector('figcaption strong').textContent;
  const expand = document.createElement('button');
  expand.type = 'button';
  expand.className = 'film-expand';
  expand.setAttribute('aria-label', '放大' + title);
  expand.title = '放大视频';
  expand.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
  film.after(expand);
  expand.addEventListener('click', () => {
    const time = film.currentTime;
    film.pause();
    dialogVideo.src = film.currentSrc || film.querySelector('source').src;
    dialogVideo.poster = film.poster;
    dialogVideo.muted = film.muted;
    dialogVideo.currentTime = time;
    dialogVideo.hidden = false;
    showArt(title);
    dialogVideo.play().catch(() => {});
  });
}
closeArt.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  dialogImage.removeAttribute('src');
  if (!dialogVideo.hidden) {
    dialogVideo.pause();
    dialogVideo.removeAttribute('src');
    dialogVideo.removeAttribute('poster');
    dialogVideo.load();
    dialogVideo.hidden = true;
  }
});
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    dialog.close();
  }
});

const caseLinks = Array.from(document.querySelectorAll('.case-nav a'));
const navbarLinks = document.querySelectorAll('.navigation a');
const caseHashes = new Set(caseLinks.map((link) => link.hash));

function markCurrentLink() {
  const hash = location.hash;
  const navbarHash = caseHashes.has(hash) || hash === '#traffic-video' ? '#selected-work' : hash;
  for (const link of navbarLinks) {
    if (link.hash === navbarHash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  for (const link of caseLinks) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', markCurrentLink);
markCurrentLink();
