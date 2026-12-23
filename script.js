// All videos and covers live in this repo (videos/, thumbnails/).
const MEDIA_BASE = "";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Load video sources. Each work clip uses thumbnails/<same-name>.jpg as its cover.
document.querySelectorAll("video[data-src]").forEach((v) => {
  // data-local = file already copied into this repo
  const base = v.hasAttribute("data-local") ? "" : MEDIA_BASE;
  v.src = base + v.dataset.src;
  if (v.closest(".clip-frame")) {
    const name = v.dataset.src.split("/").pop().replace(".mp4", ".jpg");
    v.poster = base + "thumbnails/" + name;
  }
});

/* ---------- Hero: rotating word ---------- */
const words = [...document.querySelectorAll("#wordSwap .ws")];
let wi = 0;
if (!reduceMotion && words.length > 1) {
  setInterval(() => {
    const cur = words[wi];
    wi = (wi + 1) % words.length;
    const next = words[wi];
    cur.classList.remove("is-in");
    cur.classList.add("is-out");
    next.classList.remove("is-out");
    next.classList.add("is-in");
    setTimeout(() => cur.classList.remove("is-out"), 650);
  }, 2200);
}

/* ---------- Hero: reel grows as you scroll to it ---------- */
const reelCard = document.getElementById("reelCard");
function onScroll() {
  const r = reelCard.getBoundingClientRect();
  const s = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.8)));
  reelCard.style.setProperty("--s", reduceMotion ? 1 : s.toFixed(3));
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

/* ---------- Showreel: scene sequencer ---------- */
const scenes = [...document.querySelectorAll("#reel .scene")];
const durs = scenes.map((s) => Number(s.dataset.dur) || 3000);
const total = durs.reduce((a, b) => a + b, 0);
const playBtn = document.getElementById("playBtn");
let idx = -1, sceneStart = 0, pausedAt = 0, paused = false, timer = null;

function sceneVideos(s) { return s ? [...s.querySelectorAll("video")] : []; }

function show(i) {
  const prev = scenes[idx];
  scenes.forEach((s) => s.classList.remove("was-active"));
  if (prev) {
    prev.classList.remove("is-active");
    prev.classList.add("was-active");
    sceneVideos(prev).forEach((v) => v.pause());
  }
  idx = i;
  const cur = scenes[idx];
  void cur.offsetWidth; // restart CSS animations
  cur.classList.add("is-active");
  sceneVideos(cur).forEach((v) => {
    try { v.currentTime = Number(v.dataset.start) || 0; } catch (e) {}
    v.play().catch(() => {});
  });
  sceneStart = performance.now();
  clearTimeout(timer);
  timer = setTimeout(() => show((idx + 1) % scenes.length), durs[idx]);
}

function progress() {
  if (!paused && idx >= 0) {
    const before = durs.slice(0, idx).reduce((a, b) => a + b, 0);
    const p = Math.min(1, (before + performance.now() - sceneStart) / total);
    reelCard.style.setProperty("--rp", p.toFixed(4));
  }
  requestAnimationFrame(progress);
}

playBtn.addEventListener("click", () => {
  const cur = scenes[idx];
  if (!paused) {
    paused = true;
    pausedAt = performance.now();
    clearTimeout(timer);
    sceneVideos(cur).forEach((v) => v.pause());
    reelCard.classList.add("is-paused");
    playBtn.classList.add("is-paused");
    playBtn.setAttribute("aria-label", "Play showreel");
  } else {
    paused = false;
    const elapsed = pausedAt - sceneStart;
    sceneStart = performance.now() - elapsed;
    sceneVideos(cur).forEach((v) => v.play().catch(() => {}));
    timer = setTimeout(() => show((idx + 1) % scenes.length), Math.max(0, durs[idx] - elapsed));
    reelCard.classList.remove("is-paused");
    playBtn.classList.remove("is-paused");
    playBtn.setAttribute("aria-label", "Pause showreel");
  }
});

if (scenes.length) { show(0); requestAnimationFrame(progress); }

/* ---------- Work tabs ---------- */
const tabs = document.querySelectorAll(".toggle-btn");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      document.getElementById(t.dataset.panel).hidden = !active;
    });
    pauseClips();
  });
});

/* ---------- Click-to-play clips (one at a time) ---------- */
function pauseClips(except) {
  document.querySelectorAll(".clip-frame video").forEach((v) => {
    if (v !== except && !v.paused) v.pause();
  });
}
document.querySelectorAll(".clip-frame").forEach((frame) => {
  const video = frame.querySelector("video");
  frame.querySelector(".play").addEventListener("click", () => {
    pauseClips(video);
    video.muted = false;
    video.controls = true;
    video.play();
  });
  video.addEventListener("play", () => frame.classList.add("is-playing"));
  video.addEventListener("pause", () => { if (!video.seeking) frame.classList.remove("is-playing"); });
});

/* ---------- Floating back-to-top button ---------- */
const toTop = document.getElementById("toTop");
const siteFooter = document.querySelector(".site-footer");
const updateToTop = () => {
  toTop.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.6);
  // On wide screens, rise above the footer so the button never covers "Let's talk"
  const seen = Math.max(0, window.innerHeight - siteFooter.getBoundingClientRect().top);
  toTop.style.setProperty("--lift", seen + "px");
};
window.addEventListener("resize", updateToTop);
window.addEventListener("scroll", updateToTop, { passive: true });
updateToTop();
