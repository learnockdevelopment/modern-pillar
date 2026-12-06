import type { HeroAnimationConfig } from "@/content/siteContent";

export interface HeroPhase {
  id: string;
  from: number;
  to: number;
}

export interface HeroController {
  progress: number;
  readonly introDone: boolean;
  readonly dirty: boolean;
  intro(): void;
  phase(v?: number): number;
  render(now?: number): void;
  play(): void;
  pause(): void;
  resize(): void;
  destroy(): void;
}

export const PHASES: HeroPhase[];

export function createHero(
  canvas: HTMLCanvasElement,
  options?: {
    reduce?: boolean;
    rtl?: boolean;
    dayColor?: string;
    duskColor?: string;
    glowColor?: string;
    animation?: Partial<HeroAnimationConfig>;
  }
): HeroController;
