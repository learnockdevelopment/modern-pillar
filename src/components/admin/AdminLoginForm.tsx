"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import type { ThemeTokens } from "@/lib/cms";
import { createHero, type HeroController } from "@/lib/heroScene";

interface Props {
  needsSetup: boolean;
  brandName: string;
  logoMarkUrl: string;
  studioImageUrl: string;
  theme: ThemeTokens;
}

const LOGIN_PHASES = [
  { num: "01", label: "Consultancy", sub: "Structural shell & planning", target: 0.18 },
  { num: "02", label: "Contracting", sub: "Spatial plan & fit-out", target: 0.44 },
  { num: "03", label: "Finishing", sub: "Materials & surface sweep", target: 0.68 },
  { num: "04", label: "Interiors", sub: "Dusk lighting & atmosphere", target: 0.92 },
] as const;

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

export function AdminLoginForm({
  needsSetup,
  brandName,
  logoMarkUrl,
  studioImageUrl,
  theme,
}: Props) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railFillRef = useRef<HTMLSpanElement>(null);
  const targetProgressRef = useRef<number | null>(null);
  const targetUntilRef = useRef<number>(0);

  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [activePhase, setActivePhase] = useState(0);
  const [isDusk, setIsDusk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let hero: HeroController | null = null;

    try {
      hero = createHero(canvas, {
        reduce,
        rtl: false,
        dayColor: theme.bg,
        duskColor: theme.night,
        glowColor: theme.gold,
        animation: {
          introDurationSec: 1.2,
          bobEnabled: true,
          pointerParallax: true,
        },
      });
      hero.intro();
    } catch {
      setWebglFallback(true);
      return;
    }

    if (reduce) {
      hero.progress = 0.72;
      hero.render();
      setActivePhase(2);
      if (railFillRef.current) railFillRef.current.style.width = "72%";
      return () => hero?.destroy();
    }

    let rafId = 0;
    let lastPhase = -1;
    let lastDusk = false;
    let currentP = 0.04;
    const start = performance.now();

    function frame(now: number) {
      if (!hero) return;
      const elapsed = (now - start) / 1000;

      let targetP: number;
      if (targetProgressRef.current !== null && now < targetUntilRef.current) {
        targetP = targetProgressRef.current;
      } else {
        targetProgressRef.current = null;
        // Smooth 18s architectural showcase cycle: build 0->1, dwell at dusk, glide back
        const cycle = (elapsed % 18) / 18;
        if (cycle < 0.56) {
          targetP = 0.04 + easeInOutSine(cycle / 0.56) * 0.9;
        } else if (cycle < 0.74) {
          targetP = 0.94;
        } else {
          targetP = 0.94 - easeInOutSine((cycle - 0.74) / 0.26) * 0.9;
        }
      }

      currentP += (targetP - currentP) * 0.06;
      hero.progress = currentP;
      hero.render(now);

      if (railFillRef.current) {
        railFillRef.current.style.width = `${Math.round(currentP * 1000) / 10}%`;
      }

      const idx = currentP < 0.3 ? 0 : currentP < 0.55 ? 1 : currentP < 0.8 ? 2 : 3;
      if (idx !== lastPhase) {
        lastPhase = idx;
        setActivePhase(idx);
      }
      const duskNow = currentP > 0.78;
      if (duskNow !== lastDusk) {
        lastDusk = duskNow;
        setIsDusk(duskNow);
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      hero?.destroy();
    };
  }, [theme.bg, theme.night, theme.gold]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const endpoint = needsSetup ? "/api/auth/setup" : "/api/auth/login";
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Authentication failed");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const stageStyle = {
    "--auth-bg": theme.bg,
    "--auth-night": theme.night,
    "--auth-paper": theme.paper,
    "--auth-ink": theme.ink,
    "--auth-ink2": theme.ink2,
    "--auth-gold": theme.gold,
    "--auth-gold-deep": theme.goldDeep,
    "--auth-gold-ink": theme.goldInk,
    "--auth-cream": theme.cream,
    "--auth-studio-bg": `url(${studioImageUrl || "/media/studio/studio.webp"})`,
  } as CSSProperties;

  const phaseInfo = LOGIN_PHASES[activePhase] || LOGIN_PHASES[0];

  return (
    <div
      className={`adm-auth${isDusk ? " is-dusk" : ""}${webglFallback ? " is-nogl" : ""}`}
      style={stageStyle}
    >
      <canvas ref={canvasRef} className="adm-auth__gl" aria-hidden="true" />
      <div className="adm-auth__veil" aria-hidden="true" />

      <header className="adm-auth__topbar">
        <Link href="/" className="adm-auth__brand">
          <img src={logoMarkUrl} alt="" />
          <span className="adm-auth__brandword">{brandName}</span>
          <span className="adm-auth__brandsub">CMS Studio</span>
        </Link>
        <Link href="/" className="adm-auth__back">
          &larr; Back to Website
        </Link>
      </header>

      <main className="adm-auth__stage">
        <div className="adm-auth__card">
          <p className="adm-auth__eyebrow">
            <span className="dot" />
            <span>{needsSetup ? "Initial Setup" : "Administrator Portal"}</span>
          </p>

          <h1 className="adm-auth__title">
            {needsSetup ? (
              <>
                Create your <em>studio</em> admin.
              </>
            ) : (
              <>
                Sign in to your <em>studio.</em>
              </>
            )}
          </h1>

          <p className="adm-auth__sub">
            {needsSetup
              ? "No administrator exists yet. Set up your primary admin credentials (minimum 10-character password)."
              : "Manage English & Arabic sections, 3D hero timing, projects, Cloudflare R2 media, and client enquiries."}
          </p>

          <form onSubmit={handleSubmit}>
            {needsSetup && (
              <div className="adm-field">
                <label>Full Name</label>
                <input name="name" required placeholder="Admin Name" />
              </div>
            )}
            <div className="adm-field">
              <label>Email</label>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="info@modernpillar.com"
              />
            </div>
            <div className="adm-field">
              <label>Password</label>
              <div className="adm-passwrap">
                <input
                  name="password"
                  type={showPass ? "text" : "password"}
                  required
                  minLength={needsSetup ? 10 : 1}
                  autoComplete={needsSetup ? "new-password" : "current-password"}
                  placeholder={needsSetup ? "At least 10 characters" : "••••••••••"}
                />
                <button
                  type="button"
                  className="adm-passbtn"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && <p className="adm-err">{error}</p>}

            <button
              className="adm-btn adm-btn--gold adm-auth__submit"
              disabled={busy}
            >
              {busy ? "Please wait…" : needsSetup ? "Initialize CMS & Sign In" : "Sign In →"}
            </button>
          </form>
        </div>

        <aside className="adm-auth__hud" aria-label="3D Architectural Scene Phases">
          <div className="adm-auth__cap">
            <span className="adm-auth__capnum">{phaseInfo.num} / 04</span>
            <strong className="adm-auth__captitle">{phaseInfo.label}</strong>
            <span className="adm-auth__captext">{phaseInfo.sub}</span>
          </div>

          <div className="adm-auth__rail">
            <div className="adm-auth__railtrack">
              <span ref={railFillRef} />
            </div>
            <ol>
              {LOGIN_PHASES.map((ph, idx) => (
                <li key={ph.num} className={idx <= activePhase ? "on" : ""}>
                  <button
                    type="button"
                    onClick={() => {
                      targetProgressRef.current = ph.target;
                      targetUntilRef.current = performance.now() + 4500;
                    }}
                  >
                    {ph.label}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </main>
    </div>
  );
}
