const siteTitle = "赵静的作品集";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const views = Object.fromEntries(["home", "works", "about", "case"].map(name => [
  name, document.getElementById(name + "-view"),
]));
const deck = document.getElementById("project-deck");
const carousel = document.querySelector(".project-carousel");
const dots = document.getElementById("project-dots");
const deckMotion = document.getElementById("deck-motion");
const carouselStatus = document.getElementById("carousel-status");
const groupLabel = document.getElementById("group-label");
const groups = document.getElementById("work-groups");
const groupToggle = document.querySelector(".group-toggle");
const photoWindow = document.getElementById("photo-window");
const photoWall = document.getElementById("photo-wall");
const photoMotion = document.getElementById("photo-motion");
const dialog = document.getElementById("media-dialog");
const mediaContent = dialog.querySelector(".media-content");
const mediaTitle = document.getElementById("media-title");
const mediaClose = dialog.querySelector(".media-close");
const mediaPrev = dialog.querySelector(".media-prev");
const mediaNext = dialog.querySelector(".media-next");
const groupNames = { intern: "实习经历", research: "科研项目" };

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
const workAsset = name => "assets/work/" + name;
const photoAsset = (id, tile = false) =>
  "assets/about/" + String(id).padStart(2, "0") + (tile ? "-tile" : "") + ".webp";
const projectLink = project => project.href ?? "#work/" + project.id;
const wrap = (index, length) => ((index % length) + length) % length;
const indexOfProject = id => projects.findIndex(project => project.id === id);
const defaultProjectIndex = indexOfProject("planning-media");

let activeView;
let activeCase;
let selected = defaultProjectIndex;
let carouselTimer;
let deckPaused = false;
let pointerOverDeck = false;
let focusOnDeck = false;
let gesture;
let lastSwipe = -Infinity;
let lastWheel = -Infinity;
let mediaState;
let caseMedias = [];

function motionLabel(button, paused, label) {
  const text = (paused ? "继续" : "暂停") + label;
  button.setAttribute("aria-label", text);
  button.title = text;
  button.querySelector("use").setAttribute("href", paused ? "#icon-play" : "#icon-pause");
}

function renderDeck() {
  if (deck.childElementCount) return;
  deck.innerHTML = projects.map((project, index) => {
    const [soft, base, accent, ink, button] = project.colors;
    const lines = project.lines?.map(line => "<span>" + escapeHtml(line) + "</span>").join("") ?? escapeHtml(project.title);
    const attrs = [
      "--card-soft:" + soft, "--card-base:" + base, "--card-accent:" + accent,
      "--card-ink:" + ink, "--card-button:" + button, "--card-position:" + project.coverPosition,
    ].join(";");
    return `
      <article class="project-card" data-project-index="${index}" ${project.lines ? "data-compact" : ""} style="${attrs}">
        <svg class="card-stroke" viewBox="0 0 560 540" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" opacity=".105" d="M0 107C102 32 155 4 239 0H536C473 32 431 80 320 122C219 157 106 143 0 181Z"/>
          <path stroke="white" opacity=".5" d="M359 0C434 58 328 68 308 140C290 201 446 218 468 266M555 46C460 32 455 106 386 128M569 69C483 58 487 113 418 143M568 92C494 87 503 121 455 151"/>
        </svg>
        <span class="card-rail" aria-hidden="true"></span>
        <div class="card-copy">
          <p class="card-org">${escapeHtml(project.org)}</p>
          <h2>${lines}</h2>
          <p>${escapeHtml(project.coverSubtitle ?? project.subtitle)}</p>
        </div>
        <div class="card-picture"><img src="${workAsset(project.cover + ".webp")}" alt="${escapeHtml(project.coverTitle)}" decoding="async"></div>
        <div class="card-meta">
          <div class="card-tags">${project.tags.map(tag => "<span>" + escapeHtml(tag) + "</span>").join("")}</div>
          <a class="circle card-open" href="${projectLink(project)}" aria-label="查看${escapeHtml(project.title)}">${icon("arrow")}</a>
        </div>
        <button type="button" class="card-center" data-index="${index}" tabindex="-1" aria-label="切换到${escapeHtml(project.title)}"></button>
      </article>`;
  }).join("");
  dots.innerHTML = projects.map((project, index) =>
    '<button type="button" data-index="' + index + '" aria-label="切换到' + escapeHtml(project.title) + '"></button>',
  ).join("");
}

function scheduleCarousel() {
  window.clearTimeout(carouselTimer);
  if (activeView !== "works" || reducedMotion.matches || deckPaused || pointerOverDeck ||
      focusOnDeck || document.hidden || !groups.hidden) return;
  carouselTimer = window.setTimeout(() => selectProject(selected + 1), 6700);
}

function selectProject(index, announce = false) {
  selected = wrap(index, projects.length);
  const length = projects.length;
  for (const [cardIndex, card] of [...deck.children].entries()) {
    const distance = wrap(cardIndex - selected, length);
    const slot = distance > length / 2 ? distance - length : distance;
    const active = slot === 0;
    card.dataset.slot = slot;
    card.querySelector(".card-open").hidden = !active;
    card.querySelector(".card-center").hidden = active || Math.abs(slot) > 2;
    card.setAttribute("aria-hidden", String(!active));
    if (active) dots.children[cardIndex].setAttribute("aria-current", "true");
    else dots.children[cardIndex].removeAttribute("aria-current");
  }
  groupLabel.textContent = groupNames[projects[selected].group];
  if (announce) carouselStatus.textContent = projects[selected].title + "，第 " + (selected + 1) + " 个，共 " + length + " 个项目";
  scheduleCarousel();
}

function setGroupMenu(open) {
  groups.hidden = !open;
  groupToggle.setAttribute("aria-expanded", String(open));
  scheduleCarousel();
}

function bindCarousel() {
  carousel.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    pointerOverDeck = true;
    scheduleCarousel();
  });
  carousel.addEventListener("pointerleave", () => {
    pointerOverDeck = false;
    scheduleCarousel();
  });
  for (const control of document.querySelectorAll("[data-step]")) {
    control.addEventListener("click", () => selectProject(selected + Number(control.dataset.step), true));
  }
  for (const container of [deck, dots]) {
    container.addEventListener("click", event => {
      const button = event.target.closest("[data-index]");
      if (button) selectProject(Number(button.dataset.index), true);
    });
  }
  views.works.addEventListener("focusin", event => {
    focusOnDeck = event.target.matches(":focus-visible") && Boolean(event.target.closest(".project-carousel,.deck-pager"));
    scheduleCarousel();
  });
  views.works.addEventListener("focusout", () => {
    queueMicrotask(() => {
      if (!document.activeElement.closest(".project-carousel,.deck-pager")) focusOnDeck = false;
      scheduleCarousel();
    });
  });
  views.works.addEventListener("keydown", event => {
    if (event.key === "Escape" && !groups.hidden) {
      setGroupMenu(false);
      groupToggle.focus();
    }
    if (!["ArrowLeft", "ArrowRight"].includes(event.key) ||
        !event.target.closest(".project-carousel,.deck-pager")) return;
    event.preventDefault();
    selectProject(selected + (event.key === "ArrowLeft" ? -1 : 1), true);
    if (event.target.classList.contains("card-open")) deck.querySelector('[data-slot="0"] .card-open').focus();
  });
  carousel.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  carousel.addEventListener("pointerup", event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    if (Math.abs(dx) < 37 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    lastSwipe = performance.now();
    selectProject(selected + (dx > 0 ? -1 : 1), true);
  });
  carousel.addEventListener("pointercancel", () => { gesture = undefined; });
  carousel.addEventListener("click", event => {
    if (performance.now() - lastSwipe < 300) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  carousel.addEventListener("wheel", event => {
    if (Math.abs(event.deltaX) < Math.abs(event.deltaY) || Math.abs(event.deltaX) < 8) return;
    event.preventDefault();
    if (performance.now() - lastWheel < 380) return;
    lastWheel = performance.now();
    selectProject(selected + Math.sign(event.deltaX), true);
  }, { passive: false });
  deckMotion.addEventListener("click", () => {
    deckPaused = !deckPaused;
    motionLabel(deckMotion, deckPaused, "轮播");
    scheduleCarousel();
  });
  groupToggle.addEventListener("click", () => setGroupMenu(groups.hidden));
  groups.addEventListener("click", event => {
    const button = event.target.closest("[data-group]");
    if (!button) return;
    selectProject(projects.findIndex(project => project.group === button.dataset.group), true);
    setGroupMenu(false);
    groupToggle.focus();
  });
  document.addEventListener("click", event => {
    if (!groups.hidden && !event.target.closest(".work-group")) setGroupMenu(false);
  });
  document.addEventListener("visibilitychange", scheduleCarousel);
}

const photoLanes = [
  [13, 3, 16, 5, 19], [14, 15, 2, 10, 17],
  [7, 4, 21, 12, 8], [20, 18, 1, 11, 9, 6],
];
const photoIcons = [
  "stage", "study", "stage", "stage", "layers", "people", "heart",
  "stage", "stage", "stage", "people", "heart", "map", "heart",
  "study", "study", "people", "stage", "heart", "people", "people",
];
const photoColors = ["#e4ebd3", "#fae1d0", "#dfe8f2", "#faebc8", "#eadfd7"];
const photoQueue = photos.map(photo => ({ src: photoAsset(photo.id), title: photo.title }));
const photoAngle = 28;
const photoSpeed = 18;
let fringeRows = 0;

function photoLane(ids, row, fringe = false) {
  const tiles = ids.map(id => {
    const { title, size: [width, height] } = photos[id - 1];
    const color = photoColors[wrap(id + row, photoColors.length)];
    return `
      <button type="button" ${fringe ? 'tabindex="-1"' : ""} class="photo-card" data-photo="${id - 1}" style="--photo-color:${color};--photo-aspect:${(width / height).toFixed(4)}">
        <img src="${photoAsset(id, true)}" alt="" decoding="async" width="${width}" height="${height}">
        <span class="photo-caption">${icon(photoIcons[id - 1])}<span>${escapeHtml(title)}</span></span>
      </button>`;
  });
  const laneClass = "photo-lane" + (row % 2 ? " photo-lane--reverse" : "") + (fringe ? " photo-lane--fringe" : "");
  return `
    <div class="${laneClass}" data-row="${row}" ${fringe ? 'aria-hidden="true"' : ""}>
      <div class="photo-track"><div class="photo-set">${tiles.join("")}</div></div>
    </div>`;
}

function renderPhotos() {
  if (photoWall.childElementCount) return;
  photoWall.style.setProperty("--photo-angle", -photoAngle + "deg");
  photoWall.innerHTML = photoLanes.map((lane, row) => photoLane(lane, row)).join("");
}

function layoutPhotos() {
  if (activeView !== "about" || views.about.classList.contains("static-about") || !photoWall.childElementCount) return;
  const { clientWidth: width, clientHeight: height } = photoWindow;
  if (!width || !height) return;

  // Measure along the rotated axes to keep the viewport corners covered.
  const radians = photoAngle * Math.PI / 180;
  const gap = parseFloat(getComputedStyle(photoWall).rowGap);
  const tileHeight = photoWall.querySelector(".photo-card").offsetHeight;
  const pitch = tileHeight + gap;
  const wallWidth = Math.ceil(width * Math.cos(radians) + height * Math.sin(radians) + gap * 2);
  const wallHeight = height * Math.cos(radians) + width * Math.sin(radians) + gap * 2;
  const neededRows = Math.max(0, Math.ceil((wallHeight + gap - pitch * photoLanes.length) / (2 * pitch)));
  photoWall.style.setProperty("--wall-width", wallWidth + "px");

  if (neededRows !== fringeRows) {
    for (const lane of photoWall.querySelectorAll(".photo-lane--fringe")) lane.remove();
    for (let offset = 1; offset <= neededRows; offset++) {
      for (const row of [-offset, photoLanes.length + offset - 1]) {
        const ids = Array.from({ length: 6 }, (_, slot) => 1 + wrap(row * 5 + slot * 4 + 6, photos.length));
        photoWall.insertAdjacentHTML(row < 0 ? "afterbegin" : "beforeend", photoLane(ids, row, true));
      }
    }
    fringeRows = neededRows;
  }
  const tracks = [...photoWall.querySelectorAll(".photo-track")].map(track => ({
    track, lapWidth: parseFloat(getComputedStyle(track.firstElementChild).width),
  }));
  for (const { track, lapWidth } of tracks) {
    const setsNeeded = Math.ceil(wallWidth / lapWidth) + 1;
    while (track.childElementCount < setsNeeded) {
      const copy = track.firstElementChild.cloneNode(true);
      copy.classList.add("photo-set--copy");
      copy.setAttribute("aria-hidden", "true");
      for (const button of copy.querySelectorAll("button")) button.tabIndex = -1;
      track.append(copy);
    }
    while (track.childElementCount > setsNeeded) track.lastElementChild.remove();
    const duration = lapWidth / photoSpeed;
    const phase = wrap(Number(track.parentElement.dataset.row) * .23 + .17, 1);
    track.style.setProperty("--lap-width", lapWidth + "px");
    track.style.setProperty("--duration", duration + "s");
    track.style.setProperty("--delay", -(duration * phase) + "s");
  }
}

function showMedia(index, play = false) {
  const { items } = mediaState;
  mediaState.index = wrap(index, items.length);
  const item = items[mediaState.index];
  const media = document.createElement(item.video ? "video" : "img");
  media.src = item.src;
  if (item.video) {
    media.controls = true;
    media.playsInline = true;
    media.preload = "metadata";
    if (item.poster) media.poster = item.poster;
    media.setAttribute("aria-label", item.title);
  } else {
    media.alt = item.title;
  }
  mediaContent.replaceChildren(media);
  mediaTitle.textContent = item.title;
  mediaPrev.hidden = items.length < 2;
  mediaNext.hidden = items.length < 2;
  if (item.video && play) media.play().catch(() => {});
}

function openMedia(items, index, trigger) {
  mediaState = { items, index, trigger };
  showMedia(index, true);
  if (!dialog.open) dialog.showModal();
  mediaClose.focus({ preventScroll: true });
}

function bindMedia() {
  mediaClose.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    mediaContent.replaceChildren();
    const trigger = mediaState?.trigger;
    if (trigger?.closest(".view:not([hidden])") && trigger.tabIndex >= 0) trigger.focus({ preventScroll: true });
    mediaState = undefined;
  });
  mediaPrev.addEventListener("click", () => showMedia(mediaState.index - 1));
  mediaNext.addEventListener("click", () => showMedia(mediaState.index + 1));
  dialog.addEventListener("keydown", event => {
    if (!mediaState || mediaState.items.length < 2 || event.target.tagName === "VIDEO") return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showMedia(mediaState.index + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  photoWall.addEventListener("click", event => {
    const button = event.target.closest("[data-photo]");
    if (button) openMedia(photoQueue, Number(button.dataset.photo), button);
  });
  photoWall.addEventListener("focusin", event => {
    const tile = event.target.closest(".photo-card:focus-visible");
    if (!tile || views.about.classList.contains("static-about")) return;
    const rect = tile.getBoundingClientRect();
    const x = (rect.left + rect.right) / 2;
    const y = (rect.top + rect.bottom) / 2;
    if (x < 38 || x > window.innerWidth - 38 || y < 86 || y > window.innerHeight - 22) {
      views.about.classList.add("static-about");
      tile.scrollIntoView({ block: "nearest" });
    }
  });
  photoMotion.addEventListener("click", () => {
    const paused = photoWall.classList.toggle("paused");
    motionLabel(photoMotion, paused, "照片滑动");
  });
  views.case.addEventListener("click", event => {
    const button = event.target.closest("[data-case-media]");
    if (button) openMedia(caseMedias, Number(button.dataset.caseMedia), button);
  });
}

function addCaseMedia(item) {
  const index = caseMedias.length;
  caseMedias.push({
    title: item.title,
    src: workAsset(item.video ? item.asset : item.asset + ".webp"),
    video: item.video,
    poster: item.poster ? workAsset(item.poster + ".webp") : undefined,
  });
  return index;
}

function caseFigure(item, eager = false) {
  const id = addCaseMedia(item);
  const title = escapeHtml(item.title);
  return `
    <figure class="case-figure" data-shape="${item.shape ?? ""}">
      <button type="button" data-case-media="${id}" aria-label="${item.video ? "播放并放大" : "放大"}${title}">
        <span class="case-image-wrap"><img src="${workAsset((item.poster ?? item.asset) + ".webp")}" alt="" class="case-media-image" loading="${eager ? "eager" : "lazy"}" decoding="async"></span>
        <span class="media-badge${item.video ? " media-badge--play" : ""}">${icon(item.video ? "play" : "zoom")}</span>
        ${item.duration ? '<span class="media-duration">' + item.duration + '</span>' : ""}
      </button>
      <figcaption>${title}</figcaption>
    </figure>`;
}

function caseChart(chart) {
  const id = addCaseMedia(chart.image);
  const columns = chart.years.map((year, index) =>
    '<span class="chart-col"><b>' + chart.values[index] + '</b><span class="chart-bar" style="--bar:' +
    chart.values[index] + '"></span><span>' + year + '</span></span>',
  );
  return `
    <button type="button" class="case-chart" data-case-media="${id}">
      <span class="chart-title">详细规划获奖项目数<strong>${chart.total} 项样本</strong></span>
      <span class="chart-columns">${columns.join("")}</span>
      <span class="sr-only">点击查看统计原图</span>
    </button>`;
}

function casePoints(items, className = "case-points") {
  const points = items.map(([label, copy]) =>
    "<div><dt>" + escapeHtml(label) + "</dt><dd>" + escapeHtml(copy) + "</dd></div>",
  );
  return '<dl class="' + className + '">' + points.join("") + "</dl>";
}

function casePanel(panel) {
  return `
    <section class="case-panel case-panel--${panel.style ?? "plain"}">
      <h2>${escapeHtml(panel.title)}</h2>
      ${panel.text ? "<p>" + escapeHtml(panel.text) + "</p>" : ""}
      ${panel.items ? casePoints(panel.items) : ""}
      ${panel.chart ? caseChart(panel.chart) : ""}
      ${panel.tiles ? '<div class="case-tiles" data-count="' + panel.tiles.length + '">' + panel.tiles.map(tile => caseFigure(tile)).join("") + "</div>" : ""}
      ${panel.document ? '<a class="case-document" href="' + workAsset(panel.document[0]) + '" target="_blank" rel="noopener">' + escapeHtml(panel.document[1]) + icon("up-right") + "</a>" : ""}
    </section>`;
}

function caseMetrics(metrics) {
  if (!metrics) return "";
  return `
    <section class="case-metrics" aria-label="${escapeHtml(metrics.label)}">
      <div><h2>${escapeHtml(metrics.label)}</h2><p>${escapeHtml(metrics.note)}</p></div>
      ${metrics.numbers.map(([value, unit]) => "<div><strong>" + escapeHtml(value) + "</strong><span>" + escapeHtml(unit) + "</span></div>").join("")}
    </section>`;
}

function jiuxianHeading(title, text) {
  return '<header class="jiuxian-heading"><h2>' + escapeHtml(title) + '</h2><p>' + escapeHtml(text) + '</p></header>';
}

function renderJiuxianqiao({ users, assessment, services, precedents, modules, scenes, prototypes, rollout }) {
  return `
    <section class="jiuxian-panel jiuxian-panel--lavender">
      ${jiuxianHeading("用户洞察", users.text)}
      <div class="jiuxian-grid">
        <section class="jiuxian-inset">
          <h3>典型用户与任务</h3>
          ${casePoints(users.tasks, "jiuxian-facts")}
          <p class="jiuxian-flow"><strong>通勤示意</strong> 轨道到站 → 步行接驳 → 园区办公</p>
        </section>
        <div class="jiuxian-inset jiuxian-user-art">
          ${caseFigure(users.flow)}
          <div>
            ${caseFigure(users.sketch)}
            <p>末端接驳不畅，步行联系不足。</p>
          </div>
        </div>
      </div>
      <dl class="jiuxian-stats" aria-label="地区人口估算">
        ${users.population.map(([number, unit, label]) =>
          '<div><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(number) + ' <small>' + escapeHtml(unit) + '</small></dd></div>',
        ).join("")}
      </dl>
    </section>
    <div class="jiuxian-grid">
      <section class="jiuxian-panel jiuxian-panel--dark">
        <h2>量化评估</h2>
        <p>${escapeHtml(assessment.text)}</p>
        <div class="jiuxian-assessment">
          ${caseFigure(assessment.image)}
          <ul>${assessment.layers.map(layer => "<li>" + escapeHtml(layer) + "</li>").join("")}</ul>
        </div>
      </section>
      <section class="jiuxian-panel">
        <h2>供需缺口与优先场景</h2>
        <h3 class="jiuxian-map-title">三类设施的 15 分钟步行覆盖</h3>
        <div class="jiuxian-maps">${services.maps.map(map => caseFigure(map)).join("")}</div>
        ${casePoints(services.findings, "jiuxian-facts")}
      </section>
    </div>
    <div class="jiuxian-grid">
      <section class="jiuxian-panel jiuxian-panel--lime">
        <h2>标杆拆解</h2>
        <p>${escapeHtml(precedents.text)}</p>
        ${caseFigure(precedents.image)}
        ${casePoints(precedents.comparisons, "jiuxian-comparisons")}
      </section>
      <section class="jiuxian-panel">
        <h2>七类功能模块</h2>
        <p>${escapeHtml(modules.text)}</p>
        ${caseFigure(modules.image)}
        <ul class="jiuxian-pills">${modules.names.map(name => "<li>" + escapeHtml(name) + "</li>").join("")}</ul>
      </section>
    </div>
    <section class="jiuxian-panel jiuxian-panel--lavender">
      ${jiuxianHeading("需求、功能与场景", "将需求与可复用功能对应，再结合场地条件配成具体节点。以文化体验、创新协作与近邻生活展示三种组合。")}
      <div class="jiuxian-scenes">
        ${scenes.map(scene => `
          <section class="jiuxian-scene">
            ${caseFigure(scene.image)}
            <div class="jiuxian-inset">
              <span class="jiuxian-badge">${escapeHtml(scene.category)}</span>
              <h3>${escapeHtml(scene.title)}</h3>
              ${casePoints(scene.facts, "jiuxian-scene-facts")}
            </div>
          </section>
        `).join("")}
      </div>
    </section>
    <section class="jiuxian-panel jiuxian-panel--plum">
      ${jiuxianHeading("线上服务原型", "将导览、记忆共创与设施反馈延伸到线上入口。")}
      <div class="jiuxian-grid">
        ${prototypes.map(prototype => `
          <section class="jiuxian-inset jiuxian-prototype">
            <div class="jiuxian-prototype-copy">
              <h3>${escapeHtml(prototype.title)}</h3>
              <span class="jiuxian-badge">${escapeHtml(prototype.category)}</span>
              <p>${escapeHtml(prototype.text)}</p>
            </div>
            <div class="jiuxian-prototype-art">${prototype.images.map(art => caseFigure(art)).join("")}</div>
          </section>
        `).join("")}
      </div>
    </section>
    <section class="jiuxian-panel jiuxian-panel--dark">
      ${jiuxianHeading("渐进实施路径", "不同尺度的更新点逐步联成网络。")}
      <div class="jiuxian-grid">
        <div class="jiuxian-rollout-art">
          ${caseFigure(rollout.plan)}
          ${caseFigure(rollout.evaluation)}
        </div>
        <div class="jiuxian-rollout">
          <h3 class="jiuxian-badge">方案推演</h3>
          <ol>
            ${rollout.steps.map(([label, copy]) => "<li><strong>" + escapeHtml(label) + "</strong><p>" + escapeHtml(copy) + "</p></li>").join("")}
          </ol>
          <p class="jiuxian-outcome"><strong>阶段成果</strong> ${escapeHtml(rollout.outcome)}</p>
        </div>
      </div>
    </section>`;
}

function renderCase(project, index) {
  caseMedias = [];
  const next = projects[wrap(index + 1, projects.length)];
  const lines = project.lines?.map(line => "<span>" + escapeHtml(line) + "</span>").join("") ?? escapeHtml(project.title);
  const back = '<a class="case-back" href="#works/' + project.id + '"><span class="circle">' + icon("left") + '</span>返回作品一览</a>';
  views.case.dataset.project = project.id;
  views.case.setAttribute("aria-labelledby", "case-title");
  views.case.innerHTML = `
    <div class="case-shell">
      <header class="case-nav">
        ${back}
        <a class="case-home" href="#home">${icon("home")}返回主页</a>
      </header>
      <article class="case-board">
        <div class="case-hero">
          <span class="case-rail" aria-hidden="true"></span>
          <div class="case-hero-copy">
            <p class="case-organizer">${escapeHtml(project.org)}</p>
            <h1 class="case-title" id="case-title" tabindex="-1">${lines}</h1>
            <p class="case-subtitle">${escapeHtml(project.subtitle)}</p>
            <p class="case-intro">${escapeHtml(project.intro)}</p>
            ${project.roles ? '<ul class="case-roles">' + project.roles.map(role => "<li>" + escapeHtml(role) + "</li>").join("") + "</ul>" : ""}
          </div>
          <div class="case-hero-art" style="--cover-position:${project.coverPosition}">
            ${caseFigure(picture(project.cover, project.coverTitle), true)}
            ${project.heroNote ? '<p class="case-hero-note">' + escapeHtml(project.heroNote) + '</p>' : ""}
          </div>
        </div>
        ${caseMetrics(project.metrics)}
        ${project.id === "jiuxianqiao" ? renderJiuxianqiao(project.sections)
          : project.rows.map(row => '<div class="case-row' + (row.length === 1 ? ' case-row--full' : '') + '">' + row.map(casePanel).join("") + "</div>").join("")}
      </article>
      <nav class="case-end" aria-label="继续浏览">
        ${back}
        <a class="case-next" href="${projectLink(next)}">下一项目 · ${escapeHtml(next.title)}${icon("arrow")}</a>
      </nav>
    </div>`;
}

function onMotionChange() {
  views.about.classList.toggle("static-about", reducedMotion.matches);
  deckMotion.hidden = reducedMotion.matches;
  scheduleCarousel();
}

function renderRoute(focusHeading = false) {
  const [path, id] = location.hash.slice(1).split("/");
  const index = indexOfProject(id);
  const project = projects[index];
  let view = ["works", "about"].includes(path) ? path : "home";
  if (path === "work" && project) {
    if (project.href) {
      location.replace(project.href);
      return;
    }
    view = "case";
  }

  const changed = view !== activeView || (view === "case" && activeCase !== id);
  if (dialog.open) dialog.close();
  if (activeView === "works" && view !== "works") {
    pointerOverDeck = false;
    focusOnDeck = false;
    setGroupMenu(false);
  }
  activeView = view;
  activeCase = view === "case" ? id : undefined;
  if (view === "case") {
    selected = index;
    renderCase(project, index);
  }
  onMotionChange();
  for (const [name, section] of Object.entries(views)) {
    section.hidden = name !== view;
    section.classList.remove("entering");
  }
  if (view === "works") {
    renderDeck();
    selectProject(index < 0 ? defaultProjectIndex : index);
  }
  if (view === "about") {
    renderPhotos();
    layoutPhotos();
  }
  if (changed && focusHeading) {
    views[view].classList.add("entering");
    window.scrollTo({ top: 0, behavior: "instant" });
    views[view].querySelector("h1")?.focus({ preventScroll: true });
  }
  document.title = view === "case" ? project.title + " · " + siteTitle
    : view === "works" ? "作品一览 · " + siteTitle
      : view === "about" ? "关于我 · " + siteTitle : siteTitle;
}

bindCarousel();
bindMedia();
new ResizeObserver(layoutPhotos).observe(photoWindow);
reducedMotion.addEventListener("change", onMotionChange);
window.addEventListener("hashchange", () => renderRoute(true));
renderRoute();
