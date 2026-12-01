/* Modern Pillar — page script
   Lenis smooth scroll drives three things every frame:
   1. the hero: scroll progress p (0..1) through a tall pinned section feeds the Three.js scene
      and the copy around it (headline, phase caption, rail);
   2. each before/after room: a pinned stage where scroll opens the frame, then moves a line from
      right to left, uncovering the after photo; past the end the line can be dragged;
   3. small things: the statement lighting word by word, the 21-week timeline, the nav tone. */
import { createHero } from "./hero.js";

const html = document.documentElement;
html.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 820px)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => clamp((v - a) / (b - a));
const out3 = (t) => 1 - Math.pow(1 - t, 3);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad3 = (n) => String(n).padStart(3, "0");
let vh = window.innerHeight;

/* ---------------- loader ---------------- */
const loader = $("#loader");
let loadP = 0;
function setLoad(v) {
  loadP = Math.max(loadP, v);
  $("#loaderBar").style.width = `${loadP * 100}%`;
  $("#loaderPct").textContent = pad3(Math.round(loadP * 100));
}

/* ---------------- before/after images ---------------- */
const ROOMS = small ? "media/rooms/sm/" : "media/rooms/";
$$(".ba__img").forEach((im, i) => {
  im.decoding = "async";
  if (i > 1) im.loading = "lazy";
  im.src = `${ROOMS}${im.dataset.src}.webp`;
});

/* ---------------- hero ---------------- */
const heroEl = $("#hero");
const heroA = $("#heroA"), heroB = $("#heroB"), heroCap = $("#heroCap"), heroCue = $("#heroCue");
const veil = $(".hero__veil"), railFill = $("#heroRailFill"), railItems = $$(".hero__rail li");
const CAPS = [
  ["Engineering Consultancy", "We study project requirements, evaluate practical solutions, and guide planning and design from day one."],
  ["General Contracting", "Structured construction execution aligned with your scope, agreed specifications, and close phase coordination."],
  ["Finishing", "Carefully selected materials, harmonious details, and finishing tailored to your needs and budget."],
  ["Interior Design", "Spaces that unite beauty and practicality through thoughtful layouts, textures, and color palettes."],
];
let hero = null;
try {
  hero = createHero($("#heroGl"), { reduce });
} catch (err) {
  console.warn("Modern Pillar: WebGL unavailable, showing the still hero", err);
  heroEl.classList.add("nogl");
}
setLoad(0.35);
let capIdx = -1;

function heroFrame() {
  const r = heroEl.getBoundingClientRect();
  const span = Math.max(1, r.height - vh);
  const p = clamp(-r.top / span);
  const inView = r.bottom > 0 && r.top < vh;
  if (hero) {
    hero.progress = p;
    inView ? hero.play() : hero.pause();
  }
  const a = range(p, 0.015, 0.085);
  heroA.style.opacity = 1 - a;
  heroA.style.transform = small ? `translateY(${-a * 40}px)` : `translateY(calc(-46% - ${a * 40}px))`;
  heroA.style.visibility = a >= 1 ? "hidden" : "";
  veil.style.opacity = 1 - range(p, 0.02, 0.12);
  heroCue.style.opacity = 1 - range(p, 0, 0.025);
  const b = range(p, 0.9, 0.97);
  heroB.style.opacity = b;
  heroB.style.transform = `translateY(${(1 - b) * 24}px)`;
  heroB.setAttribute("aria-hidden", b < 0.5 ? "true" : "false");
  heroEl.classList.toggle("dusk", p > 0.82);
  railFill.style.width = `${p * 100}%`;
  const idx = p < 0.3 ? 0 : p < 0.55 ? 1 : p < 0.8 ? 2 : 3;
  railItems.forEach((li, i) => li.classList.toggle("on", i <= idx));
  heroCap.classList.toggle("on", p > 0.05 && p < 0.995);
  if (idx !== capIdx) {
    capIdx = idx;
    $("#heroCapNum").textContent = `0${idx + 1} / 04`;
    $("#heroCapTitle").textContent = CAPS[idx][0];
    $("#heroCapText").textContent = CAPS[idx][1];
  }
  return { p, dark: p > 0.82 && r.top <= 40 && r.bottom > 40 };
}

/* ---------------- before/after rooms ---------------- */
const HOLD = 0.8; // past this, the line belongs to the visitor
const bas = $$(".ba").map((el) => {
  const notes = $$(".note", el).map((n) => {
    n.innerHTML = `<b>${n.textContent}</b>`;
    return { el: n, x: +n.dataset.x, y: +n.dataset.y, before: n.classList.contains("note--before"), px: 0, py: 0, out: false };
  });
  const st = {
    el, notes,
    frame: $(".ba__frame", el), zoom: $(".ba__zoom", el),
    before: $(".ba__img--before", el), imgs: $$(".ba__img", el),
    line: $(".ba__line", el), handle: $(".ba__handle", el), wash: $(".ba__wash", el),
    tagB: $(".ba__tag--before", el), tagA: $(".ba__tag--after", el),
    day: $(".ba__day b", el), days: +el.dataset.days || 90,
    range: $(".ba__range", el), focus: (+el.dataset.focus || 50) / 100,
    manual: null, W: 1, H: 1, last: "",
  };
  st.range.addEventListener("input", () => {
    st.manual = 1 - st.range.value / 1000;
    baFrame(st, true);
  });
  return st;
});

function baLayout(st) {
  st.W = st.frame.clientWidth;
  st.H = st.frame.clientHeight;
  // the photos are 16:9, cropped to cover the frame around the focus point
  const s = Math.max(st.W / 16, st.H / 9), dw = 16 * s, dh = 9 * s;
  const ox = (st.W - dw) * st.focus, oy = (st.H - dh) * 0.5;
  st.imgs.forEach((im) => (im.style.objectPosition = `${st.focus * 100}% 50%`));
  for (const n of st.notes) {
    n.px = ox + n.x * dw;
    n.py = oy + n.y * dh;
    const edge = small ? 24 : 40;
    n.out = n.px < edge || n.px > st.W - edge || n.py < 90 || n.py > st.H - (small ? 170 : 150);
    n.el.style.left = `${n.px}px`;
    n.el.style.top = `${n.py}px`;
    // before labels point back into the before side (left), after labels into the after side
    n.el.classList.toggle("flip", n.before ? n.px > st.W * 0.3 : n.px > st.W * 0.72);
  }
  st.last = "";
}

function baFrame(st, force = false) {
  const r = st.el.getBoundingClientRect();
  if (!force && (r.bottom < -vh * 0.2 || r.top > vh * 1.2)) return null;
  const q = clamp(-r.top / Math.max(1, r.height - vh));
  const { W, H } = st;

  // 1. the frame opens from an inset card to full bleed
  const k = out3(range(q, 0, 0.12));
  const ix = (1 - k) * W * (small ? 0.05 : 0.09), iy = (1 - k) * H * 0.11, rad = (1 - k) * 22;
  // 2. a slow settle of the camera
  const z = 1.08 - 0.08 * out3(range(q, 0, HOLD));
  // 3. the line crosses from right to left
  let w = inOut(range(q, 0.17, 0.76));
  const hold = q >= HOLD;
  if (!hold) st.manual = null;
  else if (st.manual !== null) w = st.manual;
  const L = W * (1 - w);
  const key = `${ix.toFixed(1)}|${iy.toFixed(1)}|${z.toFixed(4)}|${L.toFixed(1)}|${hold}`;
  if (key === st.last && !force) return { q, k };
  st.last = key;

  st.frame.style.clipPath = k < 1 ? `inset(${iy}px ${ix}px round ${rad}px)` : "none";
  st.zoom.style.transform = `scale(${z})`;
  const Lz = (L - W / 2) / z + W / 2; // the before photo lives inside the zoomed layer
  st.before.style.clipPath = `inset(0 ${Math.max(0, W - Lz)}px 0 0)`;
  const lineOn = hold || (w > 0 && w < 1) || q > 0.14;
  st.line.style.opacity = lineOn ? 1 : 0;
  st.line.style.transform = `translateX(${L}px)`;
  // keep the whole handle on screen when the line sits at an edge
  st.handle.style.transform = `translateX(${Math.max(0, 36 - L) - Math.max(0, L - (W - 36))}px)`;
  st.wash.style.transform = `translateX(${L}px)`;
  st.wash.style.opacity = hold ? 0 : Math.sin(w * Math.PI);
  st.tagB.style.opacity = clamp((L - 150) / 120);
  st.tagA.style.opacity = clamp((W - L - 150) / 120);
  st.day.textContent = pad3(Math.round(st.days * (hold ? inOut(range(q, 0.17, 0.76)) : w)));

  let bi = 0, ai = 0;
  for (const n of st.notes) {
    const sx = W / 2 + (n.px - W / 2) * z;
    let on;
    if (n.before) { on = q > 0.05 + bi * 0.025 && sx < L - 18; bi++; }
    else { on = sx > L + 18 && w > 0.04; ai++; }
    n.el.classList.toggle("on", on && !n.out && k > 0.6);
  }
  st.el.classList.toggle("hold", hold);
  st.range.tabIndex = hold ? 0 : -1;
  if (st.manual === null) st.range.value = Math.round((1 - w) * 1000);
  return { q, k };
}

/* ---------------- statement, stats, timeline ---------------- */
const statement = $("#statement");
const words = statement.textContent.trim().split(/\s+/);
statement.innerHTML = words.map((w) => `<span class="w">${w}</span> `).join("");
const wordEls = $$(".w", statement);
function statementFrame() {
  const r = statement.getBoundingClientRect();
  if (r.bottom < 0 || r.top > vh) return;
  const t = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25));
  const lit = Math.round(t * wordEls.length * 1.05);
  wordEls.forEach((w, i) => w.classList.toggle("on", i < lit));
}

const gantt = $("#gantt");
$(".gantt__weeks", gantt).innerHTML = Array.from({ length: 21 }, (_, i) => `<span>${String(i + 1).padStart(2, "0")}</span>`).join("");
const bars = $$(".gantt__bar", gantt).map((b) => ({ el: b, from: +b.style.getPropertyValue("--from"), to: +b.style.getPropertyValue("--to") }));
const now = $("#ganttNow"), nowLabel = $("#ganttWeek");
function ganttFrame() {
  const r = gantt.getBoundingClientRect();
  if (r.bottom < -100 || r.top > vh + 100) return;
  const t = clamp((vh * 0.85 - r.top) / (vh * 0.75));
  const week = t * 21;
  now.style.transform = `translateX(${t * r.width}px)`;
  nowLabel.textContent = `Week ${String(Math.min(21, Math.floor(week) + 1)).padStart(2, "0")}`;
  for (const b of bars) {
    const f = clamp((week - b.from) / (b.to - b.from));
    b.el.style.setProperty("--fill", f.toFixed(3));
    b.el.classList.toggle("lit", f * (b.to - b.from) > 0.9);
  }
}

const counters = $$("[data-count]");
const countIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    countIO.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = reduce ? 0 : 1400;
    const tick = (t) => {
      const k = dur ? clamp((t - t0) / dur) : 1;
      el.textContent = Math.round(end * out3(k));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}, { threshold: 0.6 });
counters.forEach((c) => countIO.observe(c));

const revealIO = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
}, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
$$(".reveal").forEach((el) => revealIO.observe(el));

/* ---------------- materials board ---------------- */
const spots = $$(".spot");
function pick(s) {
  spots.forEach((x) => x.classList.toggle("on", x === s));
  $("#boardName").textContent = s.dataset.name;
  $("#boardSrc").textContent = s.dataset.src;
  $("#boardUse").textContent = s.dataset.use;
}
spots.forEach((s) => {
  s.setAttribute("aria-label", s.dataset.name);
  s.addEventListener("mouseenter", () => pick(s));
  s.addEventListener("focus", () => pick(s));
  s.addEventListener("click", () => pick(s));
});
pick(spots[0]);

/* ---------------- form (demo) ---------------- */
$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  let ok = true;
  for (const name of ["name", "email"]) {
    const el = f.elements[name];
    const bad = !el.value.trim() || (name === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
    el.classList.toggle("bad", bad);
    if (bad && ok) { el.focus(); ok = false; }
  }
  if (!ok) return;
  $("#formDone").hidden = false;
  f.querySelector("button[type=submit]").disabled = true;
});

/* ---------------- nav ---------------- */
const nav = $("#nav");
let lastY = window.scrollY;
function navFrame(dark) {
  const y = window.scrollY;
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle("hide", y > lastY && y > 160);
    lastY = y;
  }
  nav.classList.toggle("dark", dark);
}
const darkBlocks = $$(".tone-dark, .words, .foot");

/* ---------------- frame loop ---------------- */
function frame() {
  const h = heroFrame();
  let dark = h.dark;
  for (const st of bas) {
    const res = baFrame(st);
    if (res) {
      const r = st.el.getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40 && res.k > 0.5) dark = true;
    }
  }
  for (const el of darkBlocks) {
    const r = el.getBoundingClientRect();
    if (r.top <= 40 && r.bottom > 40) dark = true;
  }
  statementFrame();
  ganttFrame();
  navFrame(dark);
}

function layout() {
  vh = window.innerHeight;
  bas.forEach(baLayout);
  bas.forEach((st) => baFrame(st, true));
  frame();
}
window.addEventListener("resize", layout);

const lenis = !reduce && window.Lenis ? new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 }) : null;
function raf(t) {
  if (lenis) lenis.raf(t);
  frame();
  requestAnimationFrame(raf);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
  const id = a.getAttribute("href");
  const target = id === "#top" ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
  else if (target === 0) window.scrollTo(0, 0);
  else target.scrollIntoView();
}));

/* ---------------- boot ---------------- */
async function boot() {
  layout();
  requestAnimationFrame(raf);
  const first = $$(".ba__img").slice(0, 2).map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = r; })));
  const steps = [document.fonts ? document.fonts.ready : Promise.resolve(), ...first];
  let done = 0;
  steps.forEach((s) => s.then(() => setLoad(0.35 + (0.6 * ++done) / steps.length)));
  await Promise.race([Promise.all(steps), new Promise((r) => setTimeout(r, 6000))]);
  await new Promise((r) => setTimeout(r, 250));
  setLoad(1);
  layout();
  loader.classList.add("done");
  if (hero) hero.intro();
}
boot();

// handle for testing in a hidden tab, where requestAnimationFrame does not run
window.ALCOVE = { hero, bas, frame, layout, lenis };
