"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Lenis from "lenis";
import { createHero, type HeroController } from "@/lib/heroScene";
import { normalizeHeroAnimation, type SiteContent } from "@/content/siteContent";
import type { SiteSettingsRecord } from "@/lib/cms";
import { VisitTracker } from "./VisitTracker";

interface Props {
  content: SiteContent;
  settings: SiteSettingsRecord;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const out3 = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const pad3 = (n: number) => String(n).padStart(3, "0");

function resolveMediaUrl(src: string): string {
  if (src.startsWith("/") || src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  return `/media/rooms/${src}.webp`;
}

export function ModernPillarPage({ content, settings }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeSpot, setActiveSpot] = useState(0);
  const [formDone, setFormDone] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [badFields, setBadFields] = useState<{ name?: boolean; email?: boolean }>({});

  const isRtl = content.dir === "rtl";
  const heroAnim = normalizeHeroAnimation(content.hero.animation);
  const statementWords = content.about.statement.trim().split(/\s+/);
  const currentSpot = content.materials.spots[activeSpot] ?? content.materials.spots[0];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const html = document.documentElement;
    html.classList.add("js");

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = matchMedia("(max-width: 820px)").matches;
    const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = root) =>
      el.querySelector<T>(s);
    const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = root) =>
      Array.from(el.querySelectorAll<T>(s));

    let vh = window.innerHeight;
    let disposed = false;

    /* ---------------- loader ---------------- */
    const loader = $("#loader");
    const loaderBar = $("#loaderBar");
    const loaderPct = $("#loaderPct");
    let loadP = 0;
    function setLoad(v: number) {
      loadP = Math.max(loadP, v);
      if (loaderBar) loaderBar.style.width = `${loadP * 100}%`;
      if (loaderPct) loaderPct.textContent = pad3(Math.round(loadP * 100));
    }

    /* ---------------- hero ---------------- */
    const heroEl = $("#hero");
    const heroGl = $<HTMLCanvasElement>("#heroGl");
    const heroA = $("#heroA");
    const heroB = $("#heroB");
    const heroCap = $("#heroCap");
    const heroCue = $("#heroCue");
    const veil = $(".hero__veil");
    const railFill = $("#heroRailFill");
    const railItems = $$(".hero__rail li");
    const heroCapNum = $("#heroCapNum");
    const heroCapTitle = $("#heroCapTitle");
    const heroCapText = $("#heroCapText");
    const CAPS = content.hero.caps;

    let hero: HeroController | null = null;
    if (heroGl && heroAnim.animationEnabled) {
      try {
        hero = createHero(heroGl, {
          reduce,
          rtl: isRtl,
          dayColor: settings.theme.bg,
          duskColor: settings.theme.night,
          glowColor: settings.theme.gold,
          animation: heroAnim,
        });
      } catch (err) {
        console.warn("Modern Pillar: WebGL unavailable, showing the still hero", err);
        heroEl?.classList.add("nogl");
      }
    } else if (!heroAnim.animationEnabled) {
      heroEl?.classList.add("nogl");
    }
    setLoad(0.35);
    let capIdx = -1;

    const s1 = heroAnim.step1EndPct / 100;
    const s2 = heroAnim.step2EndPct / 100;
    const s3 = heroAnim.step3EndPct / 100;
    const duskAt = heroAnim.duskRevealPct / 100;

    function heroFrame() {
      if (!heroEl) return { p: 0, dark: false };
      if (!heroAnim.animationEnabled) return { p: 0, dark: false };
      const r = heroEl.getBoundingClientRect();
      const span = Math.max(1, r.height - vh);
      const p = clamp(-r.top / span);
      const inView = r.bottom > 0 && r.top < vh;
      if (hero) {
        hero.progress = p;
        if (inView) hero.play();
        else hero.pause();
      }
      const a = range(p, 0.015, Math.max(0.03, Math.min(0.085, s1 * 0.35)));
      if (heroA) {
        heroA.style.opacity = String(1 - a);
        heroA.style.transform = small
          ? `translateY(${-a * 40}px)`
          : `translateY(calc(-46% - ${a * 40}px))`;
        heroA.style.visibility = a >= 1 ? "hidden" : "";
      }
      if (veil) veil.style.opacity = String(1 - range(p, 0.02, Math.max(0.05, Math.min(0.12, s1 * 0.45))));
      if (heroCue) heroCue.style.opacity = String(1 - range(p, 0, 0.025));
      const b = range(p, duskAt, Math.min(0.995, duskAt + 0.07));
      if (heroB) {
        heroB.style.opacity = String(b);
        heroB.style.transform = `translateY(${(1 - b) * 24}px)`;
        heroB.setAttribute("aria-hidden", b < 0.5 ? "true" : "false");
      }
      const isDusk = p > s3 + 0.02;
      heroEl.classList.toggle("dusk", isDusk);
      if (railFill) railFill.style.width = `${p * 100}%`;
      const idx = p < s1 ? 0 : p < s2 ? 1 : p < s3 ? 2 : 3;
      railItems.forEach((li, i) => li.classList.toggle("on", i <= idx));
      heroCap?.classList.toggle("on", heroAnim.showPhaseCard && p > 0.05 && p < 0.995);
      if (idx !== capIdx) {
        capIdx = idx;
        if (heroCapNum) heroCapNum.textContent = `0${idx + 1} / 04`;
        if (heroCapTitle) heroCapTitle.textContent = CAPS[idx][0];
        if (heroCapText) heroCapText.textContent = CAPS[idx][1];
      }
      return { p, dark: isDusk && r.top <= 40 && r.bottom > 40 };
    }

    /* ---------------- before/after rooms ---------------- */
    const HOLD = 0.8;
    const rangeCleanups: Array<() => void> = [];

    const bas = $$(".ba").map((el) => {
      const notes = $$(".note", el).map((n) => ({
        el: n,
        x: +(n.dataset.x ?? 0),
        y: +(n.dataset.y ?? 0),
        before: n.classList.contains("note--before"),
        px: 0,
        py: 0,
        out: false,
      }));
      const rangeInput = $<HTMLInputElement>(".ba__range", el)!;
      const st = {
        el,
        notes,
        frame: $(".ba__frame", el)!,
        zoom: $(".ba__zoom", el)!,
        before: $(".ba__img--before", el)!,
        imgs: $$<HTMLImageElement>(".ba__img", el),
        line: $(".ba__line", el)!,
        handle: $(".ba__handle", el)!,
        wash: $(".ba__wash", el)!,
        tagB: $(".ba__tag--before", el)!,
        tagA: $(".ba__tag--after", el)!,
        day: $(".ba__day b", el)!,
        days: +(el.dataset.days ?? 90),
        range: rangeInput,
        focus: (+(el.dataset.focus ?? 50)) / 100,
        manual: null as number | null,
        W: 1,
        H: 1,
        last: "",
      };
      const onInput = () => {
        st.manual = 1 - Number(st.range.value) / 1000;
        baFrame(st, true);
      };
      rangeInput.addEventListener("input", onInput);
      rangeCleanups.push(() => rangeInput.removeEventListener("input", onInput));
      return st;
    });

    type BaState = (typeof bas)[number];

    function baLayout(st: BaState) {
      st.W = st.frame.clientWidth;
      st.H = st.frame.clientHeight;
      const s = Math.max(st.W / 16, st.H / 9);
      const dw = 16 * s;
      const dh = 9 * s;
      const ox = (st.W - dw) * st.focus;
      const oy = (st.H - dh) * 0.5;
      st.imgs.forEach((im) => (im.style.objectPosition = `${st.focus * 100}% 50%`));
      for (const n of st.notes) {
        n.px = ox + n.x * dw;
        n.py = oy + n.y * dh;
        const edge = small ? 24 : 40;
        n.out =
          n.px < edge ||
          n.px > st.W - edge ||
          n.py < 90 ||
          n.py > st.H - (small ? 170 : 150);
        n.el.style.left = `${n.px}px`;
        n.el.style.top = `${n.py}px`;
        n.el.classList.toggle("flip", n.before ? n.px > st.W * 0.3 : n.px > st.W * 0.72);
      }
      st.last = "";
    }

    function baFrame(st: BaState, force = false) {
      const r = st.el.getBoundingClientRect();
      if (!force && (r.bottom < -vh * 0.2 || r.top > vh * 1.2)) return null;
      const q = clamp(-r.top / Math.max(1, r.height - vh));
      const { W, H } = st;

      const k = out3(range(q, 0, 0.12));
      const ix = (1 - k) * W * (small ? 0.05 : 0.09);
      const iy = (1 - k) * H * 0.11;
      const rad = (1 - k) * 22;
      const z = 1.08 - 0.08 * out3(range(q, 0, HOLD));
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
      const Lz = (L - W / 2) / z + W / 2;
      st.before.style.clipPath = `inset(0 ${Math.max(0, W - Lz)}px 0 0)`;
      const lineOn = hold || (w > 0 && w < 1) || q > 0.14;
      st.line.style.opacity = lineOn ? "1" : "0";
      st.line.style.transform = `translateX(${L}px)`;
      st.handle.style.transform = `translateX(${Math.max(0, 36 - L) - Math.max(0, L - (W - 36))}px)`;
      st.wash.style.transform = `translateX(${L}px)`;
      st.wash.style.opacity = String(hold ? 0 : Math.sin(w * Math.PI));
      st.tagB.style.opacity = String(clamp((L - 150) / 120));
      st.tagA.style.opacity = String(clamp((W - L - 150) / 120));
      st.day.textContent = pad3(
        Math.round(st.days * (hold ? inOut(range(q, 0.17, 0.76)) : w))
      );

      let bi = 0;
      for (const n of st.notes) {
        const sx = W / 2 + (n.px - W / 2) * z;
        let on: boolean;
        if (n.before) {
          on = q > 0.05 + bi * 0.025 && sx < L - 18;
          bi++;
        } else {
          on = sx > L + 18 && w > 0.04;
        }
        n.el.classList.toggle("on", on && !n.out && k > 0.6);
      }
      st.el.classList.toggle("hold", hold);
      st.range.tabIndex = hold ? 0 : -1;
      if (st.manual === null) st.range.value = String(Math.round((1 - w) * 1000));
      return { q, k };
    }

    /* ---------------- statement, stats, timeline ---------------- */
    const statement = $("#statement");
    const wordEls = statement ? $$(".w", statement) : [];
    function statementFrame() {
      if (!statement) return;
      const r = statement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const t = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25));
      const lit = Math.round(t * wordEls.length * 1.05);
      wordEls.forEach((w, i) => w.classList.toggle("on", i < lit));
    }

    const gantt = $("#gantt");
    const bars = gantt
      ? $$(".gantt__bar", gantt).map((b) => ({
          el: b,
          from: +b.style.getPropertyValue("--from"),
          to: +b.style.getPropertyValue("--to"),
        }))
      : [];
    const nowEl = $("#ganttNow");
    const nowLabel = $("#ganttWeek");
    function ganttFrame() {
      if (!gantt || !nowEl || !nowLabel) return;
      const r = gantt.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const t = clamp((vh * 0.85 - r.top) / (vh * 0.75));
      const week = t * 21;
      nowEl.style.transform = `translateX(${(isRtl ? -1 : 1) * t * r.width}px)`;
      const wkNum = String(Math.min(21, Math.floor(week) + 1)).padStart(2, "0");
      nowLabel.textContent = `${content.services.weekPrefix} ${wkNum}`;
      for (const b of bars) {
        const f = clamp((week - b.from) / (b.to - b.from));
        b.el.style.setProperty("--fill", f.toFixed(3));
        b.el.classList.toggle("lit", f * (b.to - b.from) > 0.9);
      }
    }

    const counters = $$("[data-count]");
    const countIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          countIO.unobserve(e.target);
          const el = e.target as HTMLElement;
          const end = +(el.dataset.count ?? 0);
          const t0 = performance.now();
          const dur = reduce ? 0 : 1400;
          const tick = (t: number) => {
            if (disposed) return;
            const k = dur ? clamp((t - t0) / dur) : 1;
            el.textContent = String(Math.round(end * out3(k)));
            if (k < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.6 }
    );
    counters.forEach((c) => countIO.observe(c));

    const revealIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            revealIO.unobserve(e.target);
          }
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }
    );
    $$(".reveal").forEach((el) => revealIO.observe(el));

    /* ---------------- nav ---------------- */
    const nav = $("#nav");
    let lastY = window.scrollY;
    function navFrame(dark: boolean) {
      if (!nav) return;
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

    const lenis = !reduce
      ? new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 })
      : null;

    let rafId = 0;
    function raf(t: number) {
      if (disposed) return;
      if (lenis) lenis.raf(t);
      frame();
      rafId = requestAnimationFrame(raf);
    }

    const anchorCleanups: Array<() => void> = [];
    $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
      const onClick = (e: MouseEvent) => {
        const id = a.getAttribute("href");
        if (!id) return;
        const target = id === "#top" ? 0 : $(id);
        if (target === null) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
        else if (target === 0) window.scrollTo(0, 0);
        else target.scrollIntoView();
      };
      a.addEventListener("click", onClick);
      anchorCleanups.push(() => a.removeEventListener("click", onClick));
    });

    /* ---------------- boot ---------------- */
    async function boot() {
      layout();
      rafId = requestAnimationFrame(raf);
      const first = $$<HTMLImageElement>(".ba__img")
        .slice(0, 2)
        .map((im) =>
          im.complete
            ? Promise.resolve()
            : new Promise<void>((r) => {
                im.onload = im.onerror = () => r();
              })
        );
      const steps: Promise<unknown>[] = [
        document.fonts ? document.fonts.ready : Promise.resolve(),
        ...first,
      ];
      let done = 0;
      steps.forEach((s) =>
        s.then(() => {
          if (!disposed) setLoad(0.35 + (0.6 * ++done) / steps.length);
        })
      );
      await Promise.race([Promise.all(steps), new Promise((r) => setTimeout(r, 6000))]);
      await new Promise((r) => setTimeout(r, 250));
      if (disposed) return;
      setLoad(1);
      layout();
      loader?.classList.add("done");
      hero?.intro();
    }
    boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", layout);
      rangeCleanups.forEach((fn) => fn());
      anchorCleanups.forEach((fn) => fn());
      countIO.disconnect();
      revealIO.disconnect();
      lenis?.destroy();
      hero?.destroy();
    };
  }, [content, settings, isRtl]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const form = e.currentTarget;
    const nameInput = form.elements.namedItem("name") as HTMLInputElement | null;
    const emailInput = form.elements.namedItem("email") as HTMLInputElement | null;
    const phoneInput = form.elements.namedItem("phone") as HTMLInputElement | null;
    const serviceInput = form.elements.namedItem("service") as HTMLSelectElement | null;
    const noteInput = form.elements.namedItem("note") as HTMLTextAreaElement | null;

    const badName = !nameInput?.value.trim();
    const badEmail =
      !emailInput?.value.trim() || !/^\S+@\S+\.\S+$/.test(emailInput.value);

    setBadFields({ name: badName, email: badEmail });
    if (badName) {
      nameInput?.focus();
      return;
    }
    if (badEmail) {
      emailInput?.focus();
      return;
    }

    const scopes = Array.from(
      form.querySelectorAll<HTMLInputElement>('input[name="scope"]:checked')
    ).map((el) => el.value);

    setFormSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: nameInput?.value.trim() || "",
          phone: phoneInput?.value.trim() || "",
          email: emailInput?.value.trim() || "",
          service: serviceInput?.value || "",
          scopes,
          details: noteInput?.value.trim() || "",
          locale: content.locale,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Failed to send request");
      }
      setFormDone(true);
      form.reset();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isRtl
            ? "تعذر إرسال الطلب، يرجى المحاولة مرة أخرى."
            : "Could not send request. Please try again."
      );
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div ref={rootRef}>
      <VisitTracker locale={content.locale} />
      {/* LOADER */}
      <div className="loader" id="loader" aria-hidden="true">
        <img className="loader__logo" src={settings.logoUrl} alt={settings.brandName} />
        <div className="loader__row mono">
          <span>{content.loader.text}</span>
          <span id="loaderPct">000</span>
        </div>
        <div className="loader__bar">
          <span id="loaderBar" />
        </div>
      </div>

      {/* NAV */}
      <header className="nav" id="nav">
        <a className="brand" href="#top" aria-label={content.nav.brandAria}>
          <img className="brand__mark" src={settings.logoMarkUrl} alt="" />
          <span className="brand__word">{settings.brandName}</span>
          <span className="brand__sub mono">{content.nav.sub}</span>
        </a>
        <nav className="nav__links" aria-label={content.nav.ariaLabel}>
          {content.nav.links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="nav__actions">
          <a
            className="nav__lang"
            href={content.nav.langHref}
            lang={content.nav.langCode}
            aria-label={content.nav.langAria}
          >
            {content.nav.langLabel}
          </a>
          <a className="btn btn--pill nav__cta" href="#enquire">
            {content.nav.cta}
          </a>
        </div>
      </header>

      <main id="top">
        {/* HERO */}
        <section
          className={`hero${!heroAnim.animationEnabled ? " nogl" : ""}`}
          id="hero"
          data-tone="light"
          aria-label={content.hero.ariaLabel}
          style={
            heroAnim.animationEnabled
              ? ({
                  "--hero-h": `${heroAnim.scrollHeightVh}vh`,
                  "--hero-h-sm": `${heroAnim.mobileScrollHeightVh}vh`,
                } as CSSProperties)
              : undefined
          }
        >
          <div className="hero__stick">
            <canvas className="hero__gl" id="heroGl" aria-hidden="true" />
            <div className="hero__veil" aria-hidden="true" />

            <div className="hero__copy hero__copy--a" id="heroA">
              <p className="eyebrow mono">
                <span className="dot" />
                {content.hero.eyebrow}
              </p>
              <h1 className="display">
                {content.hero.headlineBefore}
                <em>{content.hero.headlineEm}</em>
                {content.hero.headlineAfter}
              </h1>
              <p className="lede">{content.hero.lede}</p>
              <div className="hero__actions">
                <a className="btn btn--dark" href="#services">
                  {content.hero.primaryCta}
                </a>
                <a className="btn btn--line" href="#enquire">
                  {content.hero.secondaryCta}
                </a>
              </div>
            </div>

            <div className="hero__copy hero__copy--b" id="heroB" aria-hidden="true">
              <p className="eyebrow mono">
                <span className="dot" />
                {content.hero.duskEyebrow}
              </p>
              <p className="display">
                {content.hero.duskBefore}
                <em>{content.hero.duskEm}</em>
                {content.hero.duskAfter}
              </p>
            </div>

            <div className="hero__cap" id="heroCap" aria-live="polite">
              <span className="hero__capnum mono" id="heroCapNum">
                01 / 04
              </span>
              <span className="hero__captitle" id="heroCapTitle">
                {content.hero.caps[0][0]}
              </span>
              <span className="hero__captext" id="heroCapText">
                {content.hero.caps[0][1]}
              </span>
            </div>

            {heroAnim.showProgressRail && (
              <div className="hero__rail" aria-hidden="true">
                <div className="hero__railtrack">
                  <span id="heroRailFill" />
                </div>
                <ol>
                  {content.hero.rail.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </div>
            )}

            {heroAnim.showScrollCue && (
              <div className="hero__cue mono" id="heroCue">
                <span>{content.hero.cue}</span>
                <i />
              </div>
            )}
          </div>
        </section>

        {/* STATEMENT / ABOUT US */}
        <section className="statement tone-dark" id="about" data-tone="dark">
          <div className="wrap">
            <p className="eyebrow mono">{content.about.eyebrow}</p>
            <p className="statement__text" id="statement">
              {statementWords.map((word, idx) => (
                <span key={idx}>
                  <span className="w">{word}</span>{" "}
                </span>
              ))}
            </p>
            <dl className="stats">
              {content.about.stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="mono">{stat.label}</dt>
                  <dd data-count={stat.count}>0</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* WORK */}
        <section className="work-head tone-dark" id="work" data-tone="dark">
          <div className="wrap work-head__inner">
            <div>
              <p className="eyebrow mono">{content.work.eyebrow}</p>
              <h2 className="h2">
                {content.work.headingLine1}
                <br />
                <em>{content.work.headingEm}</em>
              </h2>
            </div>
            <p className="work-head__note">{content.work.note}</p>
          </div>
        </section>

        {content.work.projects.map((project, idx) => (
          <section
            key={project.id}
            className="ba"
            data-ba={project.id}
            data-days={project.days}
            data-focus={project.focus}
            data-tone="dark"
            aria-label={project.ariaLabel}
          >
            <div className="ba__stick">
              <div className="ba__frame">
                <div className="ba__zoom">
                  <img
                    className="ba__img ba__img--after"
                    src={resolveMediaUrl(project.afterSrc)}
                    alt={project.afterAlt}
                    loading={idx > 0 ? "lazy" : undefined}
                    decoding="async"
                  />
                  <img
                    className="ba__img ba__img--before"
                    src={resolveMediaUrl(project.beforeSrc)}
                    alt={project.beforeAlt}
                    loading={idx > 0 ? "lazy" : undefined}
                    decoding="async"
                  />
                  <div className="ba__notes">
                    {project.notes.map((note, nIdx) => (
                      <span
                        key={nIdx}
                        className={`note note--${note.type}`}
                        data-x={note.x}
                        data-y={note.y}
                      >
                        <b>{note.text}</b>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="ba__wash" aria-hidden="true" />
                <div className="ba__line" aria-hidden="true">
                  <span className="ba__handle">
                    <svg viewBox="0 0 24 24">
                      <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
                <span className="ba__tag ba__tag--before mono">
                  {content.work.beforeTag}
                </span>
                <span className="ba__tag ba__tag--after mono">
                  {content.work.afterTag}
                </span>
                <input
                  className="ba__range"
                  type="range"
                  min={0}
                  max={1000}
                  defaultValue={0}
                  aria-label={project.rangeAriaLabel}
                  tabIndex={-1}
                />
              </div>
              <div className="ba__meta">
                <span className="ba__num mono">{project.num}</span>
                <h3 className="ba__title">{project.title}</h3>
                <p className="ba__where">{project.where}</p>
              </div>
              <div className="ba__clock">
                <span className="mono ba__clocklabel">
                  {content.work.siteDayLabel}
                </span>
                <span className="ba__day">
                  <b>000</b>
                  <i>{project.daysLabel}</i>
                </span>
                <span className="ba__hint mono">{content.work.dragHint}</span>
              </div>
            </div>
          </section>
        ))}

        {/* SERVICES */}
        <section className="process" id="services" data-tone="light">
          <div className="wrap">
            <div className="process__head">
              <p className="eyebrow mono">{content.services.eyebrow}</p>
              <h2 className="h2">
                {content.services.headingLine1}
                <br />
                <em>{content.services.headingEm}</em>
              </h2>
              <p className="process__lede">{content.services.lede}</p>
            </div>
            <div className="gantt" id="gantt">
              <div className="gantt__weeks mono" aria-hidden="true">
                {Array.from({ length: 21 }, (_, i) => (
                  <span key={i}>{String(i + 1).padStart(2, "0")}</span>
                ))}
              </div>
              <div className="gantt__bars">
                {content.services.bars.map((bar) => (
                  <div
                    key={bar.label}
                    className="gantt__bar"
                    style={
                      {
                        "--from": bar.from,
                        "--to": bar.to,
                      } as CSSProperties
                    }
                  >
                    <span>{bar.label}</span>
                  </div>
                ))}
              </div>
              <div className="gantt__now" id="ganttNow">
                <span className="mono" id="ganttWeek">
                  {content.services.weekPrefix} 01
                </span>
              </div>
            </div>
            <ol className="steps">
              {content.services.steps.map((step) => (
                <li key={step.num} className="reveal">
                  <span className="steps__n mono">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* MATERIALS */}
        <section className="materials" id="materials" data-tone="light">
          <div className="wrap">
            <div className="materials__head">
              <div>
                <p className="eyebrow mono">{content.materials.eyebrow}</p>
                <h2 className="h2">
                  {content.materials.headingLine1}
                  <br />
                  <em>{content.materials.headingEm}</em>
                </h2>
              </div>
              <p className="materials__lede">{content.materials.lede}</p>
            </div>
            <figure className="board" id="board">
              <img
                src={settings.materialsImageUrl}
                alt={content.materials.imgAlt}
                loading="lazy"
                decoding="async"
              />
              {content.materials.spots.map((spot, idx) => (
                <button
                  key={`${spot.name}-${idx}`}
                  type="button"
                  className={`spot${activeSpot === idx ? " on" : ""}`}
                  style={{ "--x": spot.x, "--y": spot.y } as CSSProperties}
                  aria-label={spot.name}
                  onMouseEnter={() => setActiveSpot(idx)}
                  onFocus={() => setActiveSpot(idx)}
                  onClick={() => setActiveSpot(idx)}
                >
                  <span />
                </button>
              ))}
              {currentSpot && (
                <figcaption className="board__card" id="boardCard" aria-live="polite">
                  <span className="mono board__src" id="boardSrc">
                    {currentSpot.src}
                  </span>
                  <strong id="boardName">{currentSpot.name}</strong>
                  <span className="board__use" id="boardUse">
                    {currentSpot.use}
                  </span>
                </figcaption>
              )}
            </figure>
          </div>
        </section>

        {/* VISION & MISSION */}
        <section className="studio" id="vision" data-tone="light">
          <div className="wrap studio__grid">
            <figure className="studio__img reveal">
              <img
                src={settings.studioImageUrl}
                alt={content.vision.imgAlt}
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="studio__text">
              <p className="eyebrow mono">{content.vision.eyebrow}</p>
              <h2 className="h2">
                {content.vision.headingLine1}
                <br />
                <em>{content.vision.headingEm}</em>
              </h2>
              <p>{content.vision.mission}</p>
              <blockquote>
                <p>{content.vision.visionQuote}</p>
                <cite>
                  <span>{content.vision.citeName}</span>
                  <span className="mono">{content.vision.citeRole}</span>
                </cite>
              </blockquote>
            </div>
          </div>
        </section>

        {/* WHY MODERN PILLAR */}
        <section className="services" id="why-us" data-tone="light">
          <div className="wrap">
            <div className="services__head">
              <p className="eyebrow mono">{content.whyUs.eyebrow}</p>
              <h2 className="h2">
                {content.whyUs.headingLine1}
                <br />
                <em>{content.whyUs.headingEm}</em>
              </h2>
            </div>
            <div className="tiers">
              {content.whyUs.tiers.map((tier) => (
                <article
                  key={tier.title}
                  className={`tier${tier.main ? " tier--main" : ""} reveal`}
                >
                  <p className="tier__k mono">{tier.kicker}</p>
                  <h3>{tier.title}</h3>
                  <p className="tier__price">{tier.price}</p>
                  <ul>
                    {tier.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p className="tier__time mono">{tier.time}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CLIENTS */}
        <section className="words" id="clients" data-tone="dark">
          <div className="wrap words__grid">
            {content.clients.quotes.map((quote) => (
              <figure key={quote.author} className="quote reveal">
                <blockquote>{quote.text}</blockquote>
                <figcaption>
                  <span>{quote.author}</span>
                  <span className="mono">{quote.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* CONTACT */}
        <section className="enquire" id="enquire" data-tone="light">
          <div className="wrap enquire__grid">
            <div className="enquire__intro">
              <p className="eyebrow mono">{content.contact.eyebrow}</p>
              <h2 className="h2">
                {content.contact.headingLine1}
                <br />
                <em>{content.contact.headingEm}</em>
              </h2>
              <p>{content.contact.intro}</p>
              <dl className="contact">
                {content.contact.details.map((item) => (
                  <div key={item.label}>
                    <dt className="mono">{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <form className="form" id="form" noValidate onSubmit={handleSubmit}>
              <div className="form__row">
                <label className="field">
                  <span>{content.contact.form.fullName}</span>
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    className={badFields.name ? "bad" : undefined}
                  />
                </label>
                <label className="field">
                  <span>{content.contact.form.phone}</span>
                  <input name="phone" type="tel" autoComplete="tel" />
                </label>
              </div>
              <div className="form__row">
                <label className="field">
                  <span>{content.contact.form.email}</span>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className={badFields.email ? "bad" : undefined}
                  />
                </label>
                <label className="field">
                  <span>{content.contact.form.requestedService}</span>
                  <select name="service">
                    {content.contact.form.serviceOptions.map((opt) => (
                      <option key={opt}>{opt}</option>
                    ))}
                  </select>
                </label>
              </div>
              <fieldset className="chips">
                <legend>{content.contact.form.scopeLegend}</legend>
                {content.contact.form.scopeOptions.map((opt) => (
                  <label key={opt.value}>
                    <input type="checkbox" name="scope" value={opt.value} />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </fieldset>
              <label className="field">
                <span>{content.contact.form.detailsLabel}</span>
                <textarea
                  name="note"
                  rows={3}
                  placeholder={content.contact.form.detailsPlaceholder}
                />
              </label>
              <div className="form__foot">
                <button
                  className="btn btn--dark"
                  type="submit"
                  disabled={formDone || formSubmitting}
                >
                  {formSubmitting ? (isRtl ? "جاري الإرسال…" : "Sending…") : content.contact.form.submit}
                </button>
                <span className="form__demo mono">{content.contact.form.footNote}</span>
              </div>
              {formError && (
                <p className="form__done" style={{ background: "rgba(201,59,43,.12)", color: "#a1261a", borderColor: "rgba(201,59,43,.35)" }}>
                  {formError}
                </p>
              )}
              {formDone && (
                <p className="form__done" id="formDone">
                  {content.contact.form.doneMessage}
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className="foot" data-tone="dark">
        <div className="wrap">
          <p className="foot__word" aria-hidden="true">
            {settings.brandName}
          </p>
          <div className="foot__row">
            <p className="foot__tagline">{content.footer.tagline}</p>
            <nav aria-label={content.footer.navAria}>
              {content.footer.links.map((link) => (
                <a key={link.href} href={link.href} lang={link.lang}>
                  {link.label}
                </a>
              ))}
            </nav>
            <p className="mono">{content.footer.copyright}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
