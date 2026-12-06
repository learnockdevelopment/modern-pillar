import type { FontSettings } from "./cms";
import { isSafeAssetUrl } from "./security";

interface FontSlotConfig {
  key: keyof FontSettings;
  family: string;
  cssVar: string;
  fallbackVar: string;
}

export const FONT_SLOTS: FontSlotConfig[] = [
  {
    key: "brandFontUrl",
    family: "MPBrandFont",
    cssVar: "--font-brand",
    fallbackVar: "var(--serif)",
  },
  {
    key: "titleFontUrl",
    family: "MPTitleFont",
    cssVar: "--font-title",
    fallbackVar: "var(--serif)",
  },
  {
    key: "subtitleFontUrl",
    family: "MPSubtitleFont",
    cssVar: "--font-subtitle",
    fallbackVar: "var(--serif)",
  },
  {
    key: "descriptionFontUrl",
    family: "MPDescriptionFont",
    cssVar: "--font-description",
    fallbackVar: "var(--sans)",
  },
  {
    key: "bodyFontUrl",
    family: "MPBodyFont",
    cssVar: "--font-body",
    fallbackVar: "var(--sans)",
  },
];

const R2_FONT_URL_RE = /^https?:\/\/[^/]+\/(modern-pillar\/fonts\/[a-zA-Z0-9_-]+\.(?:ttf|otf|woff|woff2))$/i;

export function resolveFontSrc(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  const r2Match = trimmed.match(R2_FONT_URL_RE);
  if (r2Match) {
    return `/api/fonts/${r2Match[1]}`;
  }
  return trimmed;
}

export function inferFontFormat(url: string): string | null {
  const clean = url.split(/[?#]/)[0].toLowerCase();
  if (clean.endsWith(".woff2")) return "woff2";
  if (clean.endsWith(".woff")) return "woff";
  if (clean.endsWith(".ttf")) return "truetype";
  if (clean.endsWith(".otf")) return "opentype";
  return null;
}

function isCssSafeUrl(url: string): boolean {
  return isSafeAssetUrl(url) && !/["'\\()\r\n;]/.test(url);
}

export function buildCustomFontCss(fonts: FontSettings): string {
  const faceRules: string[] = [];
  const varDecls: string[] = [];

  for (const slot of FONT_SLOTS) {
    const raw = (fonts[slot.key] || "").trim();
    if (!raw || !isCssSafeUrl(raw)) continue;
    const src = resolveFontSrc(raw);
    if (!isCssSafeUrl(src)) continue;
    const fmt = inferFontFormat(src);
    const fmtPart = fmt ? ` format("${fmt}")` : "";
    faceRules.push(
      `@font-face{font-family:"${slot.family}";src:url("${src}")${fmtPart};font-display:swap;}`
    );
    varDecls.push(`${slot.cssVar}:"${slot.family}",${slot.fallbackVar};`);
  }

  if (faceRules.length === 0) return "";
  return `${faceRules.join("\n")}\n:root{${varDecls.join("")}}`;
}

