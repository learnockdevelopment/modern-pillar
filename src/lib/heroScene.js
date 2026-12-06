/* ALCOVE — hero scene
   A white foam model of an apartment sits on the studio's oak table among material swatches.
   Scroll (p = 0..1) lifts it off the table, drops the furniture in, sweeps the real materials
   across every surface (a warm line passes over the model), then turns the lamps on at dusk.
   Everything is procedural: no models or textures are downloaded. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out3 = (t) => 1 - Math.pow(1 - t, 3);
const outBack = (t) => { const c = 1.25; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// phases of the scroll, shared with the page copy
export const PHASES = [
  { id: "shell", from: 0, to: 0.3 },
  { id: "plan", from: 0.3, to: 0.55 },
  { id: "materials", from: 0.55, to: 0.8 },
  { id: "light", from: 0.8, to: 1.01 },
];

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createHero(
  canvas,
  { reduce = false, rtl = false, dayColor = "#f3f2ee", duskColor = "#1e2124", glowColor = "#f9cc04", animation = {} } = {}
) {
  const s1 = clamp((Number(animation?.step1EndPct ?? 30)) / 100, 0.1, 0.6);
  const s2 = clamp((Number(animation?.step2EndPct ?? 55)) / 100, s1 + 0.08, 0.75);
  const s3 = clamp((Number(animation?.step3EndPct ?? 80)) / 100, s2 + 0.08, 0.9);
  const duskAt = clamp((Number(animation?.duskRevealPct ?? 90)) / 100, s3 + 0.02, 0.96);
  const introDur = clamp(Number(animation?.introDurationSec ?? 1.5), 0.3, 3.0);
  const bobOn = animation?.bobEnabled !== false;
  const parallaxOn = animation?.pointerParallax !== false;
  const activePhases = [
    { id: "shell", from: 0, to: s1 },
    { id: "plan", from: s1, to: s2 },
    { id: "materials", from: s2, to: s3 },
    { id: "light", from: s3, to: 1.01 },
  ];
  const R = rng(11);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const DAY = new THREE.Color(dayColor);
  const DUSK = new THREE.Color(duskColor);
  scene.background = DAY.clone();
  scene.fog = new THREE.Fog(DAY.clone(), 15, 34);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* ---------------- procedural textures ---------------- */
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function tex(w, h, draw, srgb = true) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, maxAniso);
    return t;
  }
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

  function grain(g, x0, y0, w, h, n, dark, light) {
    for (let i = 0; i < n; i++) {
      const y = y0 + R() * h, amp = 1 + R() * 5, f = 0.002 + R() * 0.008, ph = R() * 6;
      g.strokeStyle = R() < 0.6 ? `rgba(${dark},${0.05 + R() * 0.13})` : `rgba(${light},${0.04 + R() * 0.09})`;
      g.lineWidth = 0.5 + R() * 2;
      g.beginPath();
      for (let x = x0; x <= x0 + w; x += 12) {
        const yy = y + Math.sin(x * f + ph) * amp;
        x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
  }
  function planks(base, rows = 16) {
    return tex(1024, 1024, (g, w, h) => {
      const ph = h / rows;
      for (let i = 0; i < rows; i++) {
        let x = -R() * 320;
        while (x < w) {
          const L = 240 + R() * 420, v = (R() - 0.5) * 24;
          g.fillStyle = `rgb(${(base[0] + v) | 0},${(base[1] + v * 0.85) | 0},${(base[2] + v * 0.6) | 0})`;
          g.fillRect(x, i * ph, L, ph);
          g.save(); g.beginPath(); g.rect(x, i * ph, L, ph); g.clip();
          grain(g, x, i * ph, L, ph, 9, "70,40,18", "255,230,190");
          g.restore();
          g.fillStyle = "rgba(40,22,10,.35)"; g.fillRect(x, i * ph, 1.5, ph);
          x += L;
        }
        g.fillStyle = "rgba(40,22,10,.32)"; g.fillRect(0, i * ph, w, 1.4);
      }
    });
  }
  const TX = {
    table: tex(1024, 512, (g, w, h) => {
      g.fillStyle = "#b5895b"; g.fillRect(0, 0, w, h);
      grain(g, 0, 0, w, h, 380, "84,50,22", "255,228,186");
    }),
    oak: planks([196, 160, 118]),
    oakLight: planks([206, 176, 136]),
    oakSmoked: planks([112, 78, 52]),
    walnut: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#5c3b26"; g.fillRect(0, 0, w, h);
      grain(g, 0, 0, w, h, 160, "30,16,8", "150,104,66");
    }),
    oakFurn: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#c8a679"; g.fillRect(0, 0, w, h);
      grain(g, 0, 0, w, h, 140, "92,60,30", "255,236,200");
    }),
    trav: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#d8c8ad"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const y = R() * h, hh = 1 + R() * 9;
        g.fillStyle = R() < 0.5 ? `rgba(255,246,228,${0.05 + R() * 0.14})` : `rgba(150,124,92,${0.05 + R() * 0.12})`;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3);
        g.lineTo(w, y + hh); g.lineTo(0, y + hh); g.fill();
      }
      for (let i = 0; i < 420; i++) {
        g.fillStyle = `rgba(118,94,66,${0.25 + R() * 0.3})`;
        g.beginPath(); g.ellipse(R() * w, R() * h, 0.8 + R() * 4, 0.4 + R() * 1.4, 0, 0, 7); g.fill();
      }
    }),
    terr: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#ece3d5"; g.fillRect(0, 0, w, h);
      const cols = ["#b4633d", "#8f8b84", "#d6bf9f", "#6d6258", "#c98a63", "#f5f0e7"];
      for (let i = 0; i < 1100; i++) {
        const x = R() * w, y = R() * h, r = 1.5 + R() * (R() < 0.1 ? 9 : 4), n = 3 + ((R() * 4) | 0);
        g.fillStyle = cols[(R() * cols.length) | 0];
        g.beginPath();
        for (let k = 0; k < n; k++) {
          const a = (k / n) * 6.283 + R() * 0.6, rr = r * (0.6 + R() * 0.5);
          k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        g.fill();
      }
    }),
    micro: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#d3c4ae"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = R() * w, y = R() * h, r = 20 + R() * 90;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        const c = R() < 0.5 ? "255,248,236" : "150,128,104";
        gr.addColorStop(0, `rgba(${c},${0.05 + R() * 0.06})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }),
    rug: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#d5c8b2"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = R() < 0.5 ? "rgba(120,100,76,.08)" : "rgba(255,250,240,.10)";
        g.fillRect(R() * w, R() * h, 2, 2);
      }
      g.strokeStyle = "rgba(122,98,74,.5)"; g.lineWidth = 6; g.strokeRect(22, 22, w - 44, h - 44);
      g.lineWidth = 2; g.strokeRect(38, 38, w - 76, h - 76);
    }),
    rugRed: tex(512, 512, (g, w, h) => {
      g.fillStyle = "#94553f"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(230,200,160,.45)"; g.lineWidth = 10; g.strokeRect(26, 26, w - 52, h - 52);
      g.fillStyle = "rgba(40,48,60,.35)"; g.fillRect(48, 48, w - 96, h - 96);
      g.fillStyle = "#8f4f3a"; g.fillRect(70, 70, w - 140, h - 140);
      for (let i = 0; i < 26; i++) {
        g.save(); g.translate(w / 2, h / 2); g.rotate((i / 26) * 6.283);
        g.fillStyle = "rgba(226,190,140,.35)"; g.fillRect(30, -6, 120, 12); g.restore();
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = R() < 0.5 ? "rgba(30,14,8,.10)" : "rgba(255,230,200,.07)";
        g.fillRect(R() * w, R() * h, 2, 2);
      }
    }),
    paper: tex(1400, 950, (g, w, h) => {
      g.fillStyle = "#f2ede3"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(110,130,150,.13)"; g.lineWidth = 1;
      for (let x = 0; x < w; x += 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 25) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      // pencil plan, slightly bigger than the model so it shows around the base
      g.strokeStyle = "rgba(52,52,60,.6)"; g.lineWidth = 2.2;
      const ox = 150, oy = 120, s = 68; // 1 m = 68 px
      g.strokeRect(ox, oy, 16 * s, 10.4 * s);
      g.beginPath();
      g.moveTo(ox, oy + 5.8 * s); g.lineTo(ox + 16 * s, oy + 5.8 * s);
      g.moveTo(ox + 6 * s, oy + 5.8 * s); g.lineTo(ox + 6 * s, oy + 10.4 * s);
      g.moveTo(ox + 10 * s, oy + 5.8 * s); g.lineTo(ox + 10 * s, oy + 10.4 * s);
      g.stroke();
      g.lineWidth = 1.1; g.strokeStyle = "rgba(52,52,60,.45)";
      for (let i = 0; i < 6; i++) { // dimension ticks along the bottom
        const x = ox + (i * 16 * s) / 5;
        g.beginPath(); g.moveTo(x, oy + 10.4 * s + 30); g.lineTo(x, oy + 10.4 * s + 48); g.stroke();
      }
      g.beginPath(); g.moveTo(ox, oy + 10.4 * s + 40); g.lineTo(ox + 16 * s, oy + 10.4 * s + 40); g.stroke();
      g.beginPath(); g.moveTo(ox - 40, oy); g.lineTo(ox - 40, oy + 10.4 * s); g.stroke();
      g.fillStyle = "rgba(52,52,60,.7)";
      g.font = "500 22px 'Inter Tight', Arial, sans-serif";
      g.fillText("MODERN PILLAR  —  GA PLAN  1:50", ox + 10.2 * s, oy + 10.4 * s + 92);
      g.font = "400 18px 'Inter Tight', Arial, sans-serif";
      g.fillText("16 000", ox + 7.6 * s, oy + 10.4 * s + 30);
      g.fillText("REV C  ·  14.11", 40, h - 40);
    }),
  };

  /* ---------------- materials ---------------- */
  // shared uniforms for the material sweep
  const U = {
    uEdge: { value: -14 },
    uFoam: { value: new THREE.Color("#f1f0ec") },
    uGlowCol: { value: new THREE.Color(glowColor) },
    uGlowAmt: { value: 0 },
    uInv: { value: new THREE.Matrix4() },
  };
  function designable(m) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 uInv;\nvarying vec3 vMPos;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 aMP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            aMP = instanceMatrix * aMP;
          #endif
          vMPos = (uInv * modelMatrix * aMP).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uEdge;\nuniform vec3 uFoam;\nuniform vec3 uGlowCol;\nuniform float uGlowAmt;\nvarying vec3 vMPos;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          float aSw = vMPos.x * .86 + vMPos.z * .5;
          float aK = 1.0 - smoothstep(uEdge - .5, uEdge + .5, aSw);
          diffuseColor.rgb = mix(uFoam, diffuseColor.rgb, aK);`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          roughnessFactor = mix(.84, roughnessFactor, aK);`)
        .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
          metalnessFactor *= aK;`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance *= aK;
          totalEmissiveRadiance += uGlowCol * uGlowAmt * (1.0 - smoothstep(0.0, .3, abs(aSw - uEdge)));`);
    };
    m.customProgramCacheKey = () => "alcove-designable";
    return m;
  }
  const D = (o) => designable(new THREE.MeshStandardMaterial(o));
  const P = (o) => new THREE.MeshStandardMaterial(o); // props on the table, never swept

  const foam = P({ color: "#efebe3", roughness: 0.9 });
  const M = {
    wall: D({ color: "#e7dccb", roughness: 0.95 }),
    cap: D({ color: "#2b2723", roughness: 0.7 }),
    floorLiving: D({ map: rep(TX.oak, 3, 1.8), roughness: 0.5 }),
    floorKitchen: D({ map: rep(TX.terr, 4, 3.6), roughness: 0.42 }),
    floorBed: D({ map: rep(TX.oakLight, 1.9, 1.45), roughness: 0.55 }),
    floorBath: D({ map: rep(TX.micro, 1.5, 1.6), roughness: 0.5 }),
    floorStudy: D({ map: rep(TX.oakSmoked, 1.9, 1.45), roughness: 0.48 }),
    boucle: D({ color: "#ede6d9", roughness: 0.97 }),
    leather: D({ color: "#8c4a2a", roughness: 0.42 }),
    trav: D({ map: TX.trav, roughness: 0.55 }),
    walnut: D({ map: TX.walnut, roughness: 0.45 }),
    oak: D({ map: TX.oakFurn, roughness: 0.55 }),
    brass: D({ color: "#bb965c", metalness: 1, roughness: 0.3 }),
    linen: D({ color: "#ddd1c0", roughness: 0.92 }),
    white: D({ color: "#f3efe8", roughness: 0.85 }),
    clay: D({ color: "#b8714d", roughness: 0.9 }),
    rust: D({ color: "#9a4526", roughness: 0.85 }),
    olive: D({ color: "#4a5236", roughness: 0.38 }),
    oliveWool: D({ color: "#5f6542", roughness: 0.95 }),
    greige: D({ color: "#cfc6b8", roughness: 0.6 }),
    black: D({ color: "#1d1b19", roughness: 0.25, metalness: 0.2 }),
    terracotta: D({ color: "#ae5f3b", roughness: 0.85 }),
    leaf: D({ color: "#66714c", roughness: 0.8, flatShading: true }),
    stone: D({ color: "#e2d6c4", roughness: 0.6 }),
    water: D({ color: "#a9b8b1", roughness: 0.08 }),
    rug: D({ map: TX.rug, roughness: 1 }),
    rugRed: D({ map: TX.rugRed, roughness: 1 }),
    velvet: D({ color: "#8e3c22", roughness: 0.75 }),
    lamp: D({ color: "#f3e7d2", roughness: 0.8, emissive: new THREE.Color("#ffb46a"), emissiveIntensity: 0 }),
    lampGreen: D({ color: "#2f5a3f", roughness: 0.3, emissive: new THREE.Color("#ffb46a"), emissiveIntensity: 0 }),
    mirror: D({ color: "#cfd3d0", roughness: 0.05, metalness: 0.9, emissive: new THREE.Color("#ffc58a"), emissiveIntensity: 0 }),
    smoke: D({ color: "#6e6156", roughness: 0.15, transparent: true, opacity: 0.8, emissive: new THREE.Color("#ffb46a"), emissiveIntensity: 0 }),
  };
  const glass = new THREE.MeshStandardMaterial({
    color: "#dfe8e8", roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false,
    emissive: new THREE.Color("#ffcf9a"), emissiveIntensity: 0,
  });

  /* ---------------- helpers ---------------- */
  const RB = (w, h, d, r = 0.04, seg = 3) =>
    new RoundedBoxGeometry(w, h, d, seg, Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)));
  const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const CYL = (rt, rb, h, s = 28) => new THREE.CylinderGeometry(rt, rb, h, s);
  function add(parent, geo, mat, x = 0, y = 0, z = 0, ry = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = m.receiveShadow = shadow;
    parent.add(m);
    return m;
  }

  /* ---------------- the table ---------------- */
  const table = new THREE.Group();
  scene.add(table);
  add(table, RB(12, 0.32, 6.6, 0.05), P({ map: TX.table, roughness: 0.48 }), 0, -0.16, 0.2).castShadow = false;
  const paper = add(table, new THREE.PlaneGeometry(5.6, 3.8), P({ map: TX.paper, roughness: 0.95 }), 0.05, 0.003, 0.18);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.035; paper.castShadow = false;
  // swatches and tools around the model
  {
    const s = new THREE.Group(); table.add(s); s.position.set(3.55, 0, 0.35); s.rotation.y = -0.18;
    const trav = P({ map: TX.trav, roughness: 0.55 });
    add(s, RB(0.78, 0.24, 0.52, 0.02), trav, -0.05, 0.12, -1.05, 0.1);
    add(s, RB(0.56, 0.035, 0.4, 0.008), P({ map: TX.oakFurn, roughness: 0.5 }), -0.35, 0.018, -0.25, -0.2);
    add(s, RB(0.5, 0.035, 0.36, 0.008), P({ map: TX.walnut, roughness: 0.42 }), 0.2, 0.05, -0.15, 0.25);
    add(s, RB(0.5, 0.045, 0.5, 0.01), P({ map: TX.terr, roughness: 0.45 }), -0.3, 0.023, 0.45, 0.12);
    const br = P({ color: "#bb965c", metalness: 1, roughness: 0.28 });
    for (let i = 0; i < 3; i++) {
      const rod = add(s, CYL(0.028, 0.028, 0.66, 18), br, 0.38 + i * 0.075, 0.028, 0.42 + i * 0.03);
      rod.rotation.z = Math.PI / 2; rod.rotation.y = 0.5;
    }
    add(s, RB(0.56, 0.05, 0.42, 0.02), P({ color: "#9a4526", roughness: 0.9 }), -0.1, 0.025, 1.12, -0.1);
    add(s, RB(0.54, 0.05, 0.4, 0.02), P({ color: "#ddd1c0", roughness: 0.92 }), -0.06, 0.075, 1.08, 0.06);
    add(s, RB(0.42, 0.07, 0.42, 0.03), P({ color: "#efe8db", roughness: 1 }), 0.55, 0.035, 1.0, 0.3);
    add(s, RB(0.36, 0.03, 0.26, 0.006), P({ color: "#4a5236", roughness: 0.35 }), 0.62, 0.015, -0.62, -0.4);
    add(s, RB(0.42, 0.05, 0.42, 0.01), P({ color: "#c99a7c", roughness: 0.95 }), 0.62, 0.025, 0.05, 0.5);
  }
  {
    const t = new THREE.Group(); table.add(t); t.position.set(-3.65, 0, 0.2);
    // triangular scale ruler
    const ruler = add(t, CYL(0.07, 0.07, 2.2, 3), P({ color: "#f4f1ea", roughness: 0.5 }), 0.1, 0.035, -0.3, 0);
    ruler.rotation.z = Math.PI / 2; ruler.rotation.x = Math.PI / 6; ruler.rotation.y = 0.18;
    // pencil
    const pen = new THREE.Group(); t.add(pen); pen.position.set(-0.1, 0.025, 0.45); pen.rotation.y = -0.5;
    const body = add(pen, CYL(0.025, 0.025, 0.95, 6), P({ color: "#d39b2f", roughness: 0.5 }), 0, 0, 0);
    body.rotation.z = Math.PI / 2;
    const tip = add(pen, CYL(0.0, 0.025, 0.12, 12), P({ color: "#e8c9a0", roughness: 0.7 }), -0.535, 0, 0);
    tip.rotation.z = Math.PI / 2;
    // cup and saucer
    const cer = P({ color: "#f3efe8", roughness: 0.35 });
    add(t, CYL(0.3, 0.3, 0.025, 40), cer, 0.35, 0.012, 1.25);
    add(t, CYL(0.17, 0.14, 0.24, 40), cer, 0.35, 0.145, 1.25);
    add(t, CYL(0.155, 0.155, 0.01, 40), P({ color: "#3a2416", roughness: 0.2 }), 0.35, 0.255, 1.25, 0, false);
    // rolled drawings
    const pap = P({ color: "#ece6da", roughness: 0.9 });
    for (let i = 0; i < 2; i++) {
      const r = add(t, CYL(0.085, 0.085, 1.9, 24), pap, -0.15 + i * 0.05, 0.085 + i * 0.16, -1.25 + i * 0.05);
      r.rotation.z = Math.PI / 2; r.rotation.y = 0.12 - i * 0.08;
    }
    // vase with a dried branch
    const vase = new THREE.Group(); t.add(vase); vase.position.set(-0.6, 0, 1.15);
    const pts = [];
    for (let i = 0; i <= 12; i++) { const v = i / 12; pts.push(new THREE.Vector2(0.08 + Math.sin(v * Math.PI) * 0.2 - v * 0.06, v * 0.7)); }
    add(vase, new THREE.LatheGeometry(pts, 40), P({ color: "#e9e2d4", roughness: 0.75 }), 0, 0, 0);
    const twig = P({ color: "#8a6a4a", roughness: 0.9 });
    for (let i = 0; i < 5; i++) {
      const b = add(vase, CYL(0.006, 0.01, 0.9 + R() * 0.4, 5), twig, 0, 0.95, 0);
      b.rotation.z = (R() - 0.5) * 0.6; b.rotation.x = (R() - 0.5) * 0.5;
    }
  }

  /* ---------------- the model (built in metres, shown at 1:4) ---------------- */
  const S = 0.25;
  const BASE_Y = 0.3 * S + 0.004;
  const model = new THREE.Group();
  model.scale.setScalar(S);
  scene.add(model);
  add(model, BOX(16.8, 0.3, 11.2), foam, 0, -0.15, 0);

  const FLOOR = 0.04;
  const floors = [
    [-8, 1.6, -5.2, 0.6, "floorLiving"], [1.6, 8, -5.2, 0.6, "floorKitchen"],
    [-8, -2, 0.6, 5.2, "floorBed"], [-2, 2, 0.6, 5.2, "floorBath"], [2, 8, 0.6, 5.2, "floorStudy"],
  ];
  for (const [x1, x2, z1, z2, m] of floors) add(model, BOX(x2 - x1, FLOOR, z2 - z1), M[m], (x1 + x2) / 2, FLOOR / 2, (z1 + z2) / 2).castShadow = false;

  // walls cut at 2.2 m, as on a presentation model; window glass sits in the openings
  const H = 2.2, T = 0.2;
  const wallMats = [M.wall, M.wall, M.cap, M.wall, M.wall, M.wall];
  function wall(axis, fixed, from, to, holes = []) {
    let cur = from;
    const seg = (a, b, y0, y1, capped) => {
      if (b - a < 0.01) return;
      const L = b - a, mid = (a + b) / 2, hh = y1 - y0;
      const geo = axis === "x" ? BOX(L, hh, T) : BOX(T, hh, L);
      const m = new THREE.Mesh(geo, capped ? wallMats : M.wall);
      m.position.set(axis === "x" ? mid : fixed, y0 + hh / 2, axis === "x" ? fixed : mid);
      m.castShadow = m.receiveShadow = true;
      model.add(m);
    };
    for (const h of holes) {
      seg(cur, h.a, 0, H, true);
      if (h.sill > 0) seg(h.a, h.b, 0, h.sill, false);
      if (h.glass) {
        const gl = new THREE.Mesh(axis === "x" ? BOX(h.b - h.a, H - 0.12 - h.sill, 0.03) : BOX(0.03, H - 0.12 - h.sill, h.b - h.a), glass);
        gl.position.set(axis === "x" ? (h.a + h.b) / 2 : fixed, h.sill + (H - 0.12 - h.sill) / 2, axis === "x" ? fixed : (h.a + h.b) / 2);
        model.add(gl);
        // slim frame mullion on tall windows
        if (h.sill < 0.4) {
          const mul = new THREE.Mesh(axis === "x" ? BOX(0.05, H - h.sill, 0.08) : BOX(0.08, H - h.sill, 0.05), M.black);
          mul.position.copy(gl.position);
          model.add(mul);
        }
      }
      cur = h.b;
    }
    seg(cur, to, 0, H, true);
  }
  const win = (a, b, sill) => ({ a, b, sill, glass: true });
  const door = (a, b) => ({ a, b, sill: 0, glass: false });
  wall("x", -5.3, -8.1, 8.1, [win(-6.3, -4.9, 0.12), win(-4.4, -3.0, 0.12), win(-2.5, -1.1, 0.12), win(4.0, 5.4, 1.0)]);
  wall("x", 5.3, -8.1, 8.1, [win(-5.9, -4.2, 0.45), win(-0.6, 0.6, 1.1), win(4.3, 5.8, 0.75)]);
  wall("z", -8, -5.2, 5.2);
  wall("z", 8, -5.2, 5.2);
  wall("x", 0.6, -7.9, 7.9, [door(-3.1, -2.25), door(-0.5, 0.4), door(2.25, 3.1)]);
  wall("z", -2, 0.7, 5.2);
  wall("z", 2, 0.7, 5.2);

  /* ---------------- furniture: each piece drops in during the plan phase ---------------- */
  const pieces = [];
  function piece(x, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, FLOOR, z);
    g.rotation.y = ry;
    g.userData.y = FLOOR;
    model.add(g);
    pieces.push(g);
    return g;
  }
  function tree(parent, x, z, potMat, potR = 0.32, potH = 0.5, scale = 1) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(scale); parent.add(t);
    add(t, CYL(potR, potR * 0.82, potH), potMat, 0, potH / 2, 0);
    add(t, CYL(0.035, 0.05, 1.0, 8), M.walnut, 0, potH + 0.5, 0);
    const blobs = [[0, 1.55, 0, 0.42], [0.28, 1.35, 0.1, 0.3], [-0.26, 1.42, -0.08, 0.32], [0.05, 1.85, -0.1, 0.3], [-0.1, 1.2, 0.22, 0.24]];
    for (const [bx, by, bz, br] of blobs) add(t, new THREE.IcosahedronGeometry(br, 1), M.leaf, bx, by + potH - 0.5, bz);
    return t;
  }
  const lamps = [];
  function floorLamp(parent, x, z, shadeMat = M.lamp, h = 1.5) {
    add(parent, CYL(0.17, 0.19, 0.03), M.brass, x, 0.015, z);
    add(parent, CYL(0.014, 0.014, h, 10), M.brass, x, h / 2, z);
    const sh = add(parent, CYL(0.19, 0.26, 0.32, 32, 1), shadeMat, x, h + 0.05, z);
    lamps.push(sh);
  }

  // LIVING
  { const p = piece(-3.9, -2.45); add(p, RB(4.8, 0.025, 3.4, 0.01), M.rug, 0, 0.0125, 0, 0, false).receiveShadow = true; }
  {
    const p = piece(-3.9, -3.75);
    add(p, RB(3.3, 0.4, 1.0, 0.14), M.boucle, 0, 0.22, 0);
    add(p, RB(3.3, 0.48, 0.3, 0.14), M.boucle, 0, 0.62, -0.36);
    add(p, RB(0.34, 0.58, 1.0, 0.16), M.boucle, -1.5, 0.32, 0);
    add(p, RB(0.34, 0.58, 1.0, 0.16), M.boucle, 1.5, 0.32, 0);
    const c1 = add(p, RB(0.52, 0.44, 0.16, 0.07), M.rust, -0.95, 0.62, -0.16); c1.rotation.x = -0.2;
    const c2 = add(p, RB(0.5, 0.42, 0.16, 0.07), M.oliveWool, 0.95, 0.62, -0.16); c2.rotation.x = -0.2;
    const c3 = add(p, RB(0.46, 0.4, 0.15, 0.07), M.linen, -0.45, 0.6, -0.14); c3.rotation.x = -0.2; c3.rotation.z = 0.1;
  }
  { const p = piece(-3.9, -2.3); add(p, RB(1.55, 0.36, 0.95, 0.09), M.trav, 0, 0.18, 0); add(p, CYL(0.2, 0.12, 0.08), M.clay, 0.3, 0.4, 0.05); add(p, RB(0.34, 0.05, 0.26, 0.01), M.linen, -0.35, 0.385, -0.1, 0.3); }
  for (const x of [-5.0, -2.8]) {
    const p = piece(x, -0.85, x < -4 ? 0.25 : -0.25);
    add(p, RB(0.8, 0.16, 0.74, 0.06), M.leather, 0, 0.34, 0);
    const back = add(p, RB(0.8, 0.52, 0.12, 0.05), M.leather, 0, 0.6, 0.33); back.rotation.x = 0.2;
    for (const sx of [-0.42, 0.42]) {
      add(p, BOX(0.05, 0.05, 0.8), M.walnut, sx, 0.52, 0);
      add(p, BOX(0.05, 0.5, 0.05), M.walnut, sx, 0.25, -0.34);
      add(p, BOX(0.05, 0.5, 0.05), M.walnut, sx, 0.25, 0.34);
    }
  }
  {
    // fluted walnut wall on the left
    const p = piece(-7.8, -2.3);
    const n = 46, slat = new THREE.InstancedMesh(BOX(0.12, H - 0.04, 0.07), M.walnut, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { m4.makeTranslation(0, (H - 0.04) / 2, -2.5 + i * 0.11); slat.setMatrixAt(i, m4); }
    slat.castShadow = slat.receiveShadow = true;
    p.add(slat);
  }
  { const p = piece(-7.15, -4.6); tree(p, 0, 0, M.terracotta); }
  { const p = piece(-6.6, -4.25); floorLamp(p, 0, 0); }
  {
    const p = piece(-0.55, -2.2);
    add(p, RB(1.05, 0.06, 2.3, 0.02), M.oak, 0, 0.74, 0);
    add(p, RB(0.1, 0.7, 0.55, 0.02), M.oak, 0, 0.36, -0.75);
    add(p, RB(0.1, 0.7, 0.55, 0.02), M.oak, 0, 0.36, 0.75);
    for (const sx of [-0.72, 0.72]) for (const sz of [-0.72, 0, 0.72]) {
      add(p, RB(0.44, 0.06, 0.44, 0.02), M.linen, sx, 0.46, sz);
      add(p, RB(0.4, 0.42, 0.4, 0.02), M.oak, sx, 0.21, sz);
      add(p, RB(0.04, 0.42, 0.44, 0.015), M.oak, sx + (sx < 0 ? -0.22 : 0.22), 0.7, sz);
    }
  }
  { const p = piece(-0.55, -2.2); add(p, new THREE.SphereGeometry(0.3, 32, 20), M.lamp, 0, 1.78, 0); add(p, CYL(0.006, 0.006, 0.12, 6), M.black, 0, 2.12, 0); lamps.push(p.children[0]); }

  // KITCHEN
  {
    const p = piece(4.55, -4.86);
    add(p, RB(4.9, 0.86, 0.62, 0.015), M.oak, 0, 0.43, 0);
    for (let i = 0; i < 14; i++) add(p, BOX(0.012, 0.8, 0.01), M.walnut, -2.35 + i * 0.36, 0.43, 0.312, 0, false);
    add(p, RB(4.94, 0.05, 0.68, 0.008), M.trav, 0, 0.885, 0.02);
    add(p, RB(4.9, 1.0, 0.04, 0.005), M.trav, 0, 1.4, -0.3);
    add(p, BOX(0.62, 0.012, 0.44), M.black, -1.2, 0.912, 0.04);
    add(p, BOX(0.56, 0.01, 0.38), M.stone, 0.15, 0.912, 0.04);
    add(p, CYL(0.016, 0.016, 0.34, 10), M.brass, 0.15, 1.08, -0.18);
    add(p, RB(1.7, 0.05, 0.26, 0.01), M.oak, -1.3, 1.68, -0.18);
    add(p, CYL(0.07, 0.06, 0.18), M.stone, -1.7, 1.8, -0.18);
    add(p, CYL(0.09, 0.09, 0.08), M.clay, -1.2, 1.745, -0.18);
    add(p, CYL(0.06, 0.07, 0.22), M.white, 1.6, 1.02, -0.12);
  }
  {
    const p = piece(7.53, -3.75);
    add(p, RB(0.72, 2.16, 2.6, 0.015), M.greige, 0, 1.08, 0);
    add(p, BOX(0.02, 0.62, 0.62), M.black, -0.37, 1.12, 0.5);
    add(p, BOX(0.01, 2.1, 0.01), M.black, -0.365, 1.08, -0.4);
  }
  {
    const p = piece(4.55, -2.55);
    add(p, RB(3.1, 0.93, 1.08, 0.03), M.trav, 0, 0.465, 0);
    add(p, CYL(0.22, 0.15, 0.09), M.stone, 0.5, 0.975, 0);
    for (let i = 0; i < 5; i++) add(p, new THREE.SphereGeometry(0.055, 16, 12), D({ color: "#e0b93c", roughness: 0.6 }), 0.42 + (i % 3) * 0.08, 1.03 + (i > 2 ? 0.05 : 0), -0.05 + (i % 2) * 0.09);
    const towel = add(p, RB(0.3, 0.02, 0.7, 0.005), M.linen, 1.3, 0.94, 0.15); towel.rotation.z = -0.05;
  }
  for (const x of [3.65, 4.55, 5.45]) {
    const p = piece(x, -1.72);
    add(p, CYL(0.21, 0.19, 0.05, 28), M.oak, 0, 0.67, 0);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.78; add(p, CYL(0.022, 0.026, 0.66, 8), M.oak, Math.cos(a) * 0.14, 0.33, Math.sin(a) * 0.14); }
    add(p, new THREE.TorusGeometry(0.14, 0.012, 8, 28), M.oak, 0, 0.25, 0).rotation.x = Math.PI / 2;
  }
  for (const x of [3.85, 5.25]) {
    const p = piece(x, -2.55);
    const g = add(p, new THREE.SphereGeometry(0.22, 32, 20), M.smoke, 0, 1.8, 0);
    add(p, CYL(0.05, 0.05, 0.05, 16), M.brass, 0, 2.03, 0);
    add(p, CYL(0.005, 0.005, 0.14, 6), M.black, 0, 2.13, 0);
    lamps.push(g);
  }

  // BEDROOM
  { const p = piece(-5, 3.05); add(p, RB(3.6, 0.025, 2.4, 0.01), M.rug, 0, 0.0125, 0, 0, false).receiveShadow = true; }
  { const p = piece(-5, 0.79); for (let i = 0; i < 8; i++) add(p, RB(0.44, 1.3, 0.15, 0.06), M.linen, -1.575 + i * 0.45, 0.68, 0); }
  {
    const p = piece(-5, 1.97);
    add(p, RB(2.05, 0.24, 2.3, 0.03), M.oak, 0, 0.12, 0);
    add(p, RB(1.88, 0.2, 2.15, 0.07), M.white, 0, 0.34, 0);
    add(p, RB(1.98, 0.07, 1.45, 0.03), M.clay, 0, 0.465, 0.38);
    add(p, RB(2.02, 0.03, 0.42, 0.01), M.rust, 0, 0.51, 0.82);
    add(p, RB(0.64, 0.16, 0.36, 0.07), M.white, -0.42, 0.52, -0.82);
    add(p, RB(0.64, 0.16, 0.36, 0.07), M.white, 0.42, 0.52, -0.82);
    add(p, RB(0.5, 0.14, 0.26, 0.06), M.clay, -0.3, 0.55, -0.6);
    add(p, RB(0.5, 0.14, 0.26, 0.06), M.linen, 0.32, 0.55, -0.6);
  }
  for (const x of [-6.48, -3.52]) {
    const p = piece(x, 0.9);
    add(p, RB(0.52, 0.06, 0.36, 0.01), M.walnut, 0, 0.5, 0);
    const sc = add(p, new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.lamp, 0, 1.25, -0.12);
    sc.rotation.x = Math.PI / 2; lamps.push(sc);
    if (x > -4) { add(p, CYL(0.05, 0.08, 0.22), M.stone, 0.1, 0.64, 0); }
  }
  {
    const p = piece(-7.0, 3.9, 0.7);
    add(p, RB(0.82, 0.42, 0.82, 0.26), M.oliveWool, 0, 0.22, 0);
    add(p, RB(0.82, 0.52, 0.32, 0.15), M.oliveWool, 0, 0.6, -0.28);
  }
  { const p = piece(-6.55, 4.75); add(p, CYL(0.21, 0.24, 0.46), M.trav, 0, 0.23, 0); add(p, CYL(0.1, 0.1, 0.03), M.clay, 0, 0.475, 0); }

  // BATH
  {
    const p = piece(0, 4.5);
    add(p, RB(1.78, 0.56, 0.84, 0.27, 4), M.stone, 0, 0.28, 0);
    add(p, RB(1.5, 0.02, 0.6, 0.01, 2), M.water, 0, 0.54, 0, 0, false);
  }
  {
    const p = piece(-1.66, 2.45);
    add(p, RB(0.5, 0.3, 1.25, 0.02), M.oak, 0, 0.72, 0);
    add(p, CYL(0.21, 0.17, 0.14, 32), M.trav, 0.02, 0.94, 0.15);
    add(p, BOX(0.18, 0.03, 0.03), M.brass, -0.16, 1.12, 0.15);
    const mir = add(p, RB(0.03, 0.95, 0.6, 0.012), M.mirror, -0.2, 1.62, 0.15);
    lamps.push(mir);
    add(p, CYL(0.06, 0.07, 0.2), M.stone, 0.05, 0.97, -0.4);
  }
  {
    const p = piece(1.05, 1.75);
    add(p, BOX(0.025, 2.0, 1.45), glass, 0, 1.0, 0, 0, false);
    add(p, BOX(0.035, 2.0, 0.035), M.brass, 0, 1.0, 0.72);
    add(p, CYL(0.13, 0.13, 0.02, 24), M.brass, 0.5, 1.95, -0.3);
  }
  { const p = piece(1.45, 4.6); tree(p, 0, 0, M.stone, 0.2, 0.36, 0.62); }

  // STUDY
  {
    const p = piece(5.6, 0.9);
    add(p, BOX(4.5, 2.16, 0.05), M.olive, 0, 1.08, -0.17);
    for (let i = 0; i < 5; i++) add(p, BOX(0.05, 2.16, 0.36), M.olive, -2.225 + i * 1.1125, 1.08, 0);
    const shelfY = [0.04, 0.5, 0.96, 1.42, 1.88];
    for (const y of shelfY) add(p, BOX(4.5, 0.04, 0.36), M.olive, 0, y, 0);
    add(p, CYL(0.014, 0.014, 4.5, 8), M.brass, 0, 2.06, 0.24).rotation.z = Math.PI / 2;
    // books
    const pal = ["#7a3b2a", "#2f3d33", "#c9b48f", "#4e5a6b", "#a0643f", "#ddd2bf", "#3d2c24", "#8c7a52", "#6b2f2a", "#b7a07a"];
    const mats4 = []; const cols = [];
    for (let bay = 0; bay < 4; bay++) for (let lv = 0; lv < 4; lv++) {
      let x = -2.2 + bay * 1.1125 + 0.05;
      const xEnd = x + 1.0;
      while (x < xEnd - 0.05) {
        if (R() < 0.08) { x += 0.12 + R() * 0.15; continue; }
        const w = 0.03 + R() * 0.035, h = 0.26 + R() * 0.14;
        mats4.push([x + w / 2, shelfY[lv] + 0.02 + h / 2, 0.02, w, h]);
        cols.push(pal[(R() * pal.length) | 0]);
        x += w + 0.004;
      }
    }
    const books = new THREE.InstancedMesh(BOX(1, 1, 0.24), D({ color: "#ffffff", roughness: 0.75 }), mats4.length);
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    mats4.forEach(([x, y, z, w, h], i) => {
      m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, 1));
      books.setMatrixAt(i, m4); books.setColorAt(i, c.set(cols[i]));
    });
    books.castShadow = books.receiveShadow = true;
    p.add(books);
  }
  {
    const p = piece(3.95, 1.32);
    const lad = new THREE.Group(); p.add(lad); lad.rotation.x = -0.2;
    for (const sx of [-0.22, 0.22]) add(lad, BOX(0.045, 2.3, 0.045), M.oak, sx, 1.15, 0);
    for (let i = 0; i < 7; i++) add(lad, BOX(0.44, 0.03, 0.045), M.oak, 0, 0.25 + i * 0.3, 0);
  }
  { const p = piece(5.6, 3.25); add(p, RB(3.7, 0.025, 2.5, 0.01), M.rugRed, 0, 0.0125, 0, 0, false).receiveShadow = true; }
  {
    const p = piece(5.6, 3.25);
    add(p, RB(1.95, 0.06, 0.92, 0.02), M.walnut, 0, 0.76, 0);
    add(p, RB(0.5, 0.73, 0.82, 0.02), M.walnut, -0.68, 0.365, 0);
    add(p, RB(0.5, 0.73, 0.82, 0.02), M.walnut, 0.68, 0.365, 0);
    add(p, CYL(0.08, 0.09, 0.02), M.brass, -0.6, 0.8, 0.15);
    add(p, CYL(0.012, 0.012, 0.4, 8), M.brass, -0.6, 1.0, 0.15);
    const shade = add(p, new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.lampGreen, -0.6, 1.14, 0.15);
    lamps.push(shade);
    add(p, RB(0.34, 0.06, 0.24, 0.01), M.rust, 0.4, 0.82, 0.1, 0.2);
    add(p, RB(0.3, 0.05, 0.22, 0.01), M.linen, 0.42, 0.875, 0.1, 0.1);
  }
  {
    const p = piece(5.6, 2.4, Math.PI);
    add(p, RB(0.62, 0.12, 0.56, 0.05), M.leather, 0, 0.5, 0);
    add(p, RB(0.62, 0.55, 0.1, 0.05), M.leather, 0, 0.82, 0.26);
    add(p, CYL(0.03, 0.03, 0.42, 10), M.brass, 0, 0.23, 0);
    add(p, CYL(0.3, 0.3, 0.025, 5), M.black, 0, 0.0125, 0);
  }
  {
    const p = piece(7.1, 4.35, -0.75);
    add(p, RB(0.88, 0.42, 0.82, 0.16), M.velvet, 0, 0.25, 0);
    add(p, RB(0.88, 0.62, 0.26, 0.12), M.velvet, 0, 0.62, -0.3);
    add(p, RB(0.18, 0.5, 0.82, 0.08), M.velvet, -0.4, 0.38, 0);
    add(p, RB(0.18, 0.5, 0.82, 0.08), M.velvet, 0.4, 0.38, 0);
  }
  { const p = piece(7.55, 3.45); floorLamp(p, 0, 0, M.lamp, 1.45); }

  // stagger: each piece drops in turn, front-to-back within the sweep order
  pieces.forEach((g, i) => { g.userData.t0 = (i / pieces.length) * 0.82; g.visible = false; });

  /* ---------------- lights ---------------- */
  const hemi = new THREE.HemisphereLight("#fff4e4", "#b6a183", 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffe7c8", 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const SUN_OFF = new THREE.Vector3(-6, 10, 5.5);

  const roomLights = [
    [-3.9, 1.7, -2.4, 1.1], [-0.6, 1.6, -2.2, 0.55], [4.6, 1.6, -2.6, 0.9],
    [-5, 1.4, 2.6, 0.8], [0, 1.6, 3.2, 0.6], [5.6, 1.5, 3.0, 0.8],
  ].map(([x, y, z, k]) => {
    const l = new THREE.PointLight("#ffb466", 0, 0, 2);
    l.position.set(x, y, z);
    l.userData.k = k;
    model.add(l);
    return l;
  });

  /* ---------------- camera rig ---------------- */
  const tgt = new THREE.Vector3();
  const cam = { r: 8.6, pol: 0.98, az: 0.2 };
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const onPointerMove = (e) => {
    ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!reduce && parallaxOn) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
  }

  let W = 1, Hh = 1, aspect = 1;
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    W = Math.max(1, r.width); Hh = Math.max(1, r.height); aspect = W / Hh;
    renderer.setSize(W, Hh, false);
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 40 : 30;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* ---------------- state ---------------- */
  let p = 0, dirty = true, introT = reduce ? 1 : 0, introStart = 0, armed = reduce;
  const t0 = performance.now();
  const bg = new THREE.Color();
  const GLASS_DAY = new THREE.Color("#dfe8e8"), GLASS_DUSK = new THREE.Color("#33404d");

  function apply(now) {
    const time = (now - t0) / 1000;
    // intro: the model is set down on the table
    if (!armed) introStart = time; // held above the table until the page is ready
    introT = reduce ? 1 : clamp((time - introStart - 0.25) / introDur, 0, 1);
    const drop = 1 - out3(introT);

    const rise = inOut(range(p, Math.min(0.03, s1 * 0.15), s1));
    const plan = range(p, s1, Math.min(s3 - 0.02, s2 + 0.01));
    const mat = inOut(range(p, Math.max(s1, s2 - 0.01), s3));
    const lit = inOut(range(p, Math.max(s2, s3 - 0.02), Math.min(0.98, duskAt + 0.04)));
    const orbit = inOut(range(p, Math.max(0.05, s1 - 0.02), 1));

    // model lifts off the table and squares up to the camera
    const bob = reduce || !bobOn ? 0 : Math.sin(time * 0.9) * 0.03 * rise;
    model.position.set(0, BASE_Y + rise * 1.75 + drop * 1.2 + bob, 0);
    model.rotation.set(Math.sin(rise * Math.PI) * 0.1 + drop * 0.05, lerp(-0.2, 0, rise) + drop * 0.18, drop * -0.04);
    table.position.y = -rise * 3.4 - orbit * 4;
    table.visible = orbit < 0.98;

    // furniture
    for (const g of pieces) {
      const l = range(plan, g.userData.t0, g.userData.t0 + 0.18);
      g.visible = l > 0;
      if (!g.visible) continue;
      g.position.y = g.userData.y + (1 - out3(l)) * 2.2;
      const s = lerp(0.82, 1, outBack(l));
      g.scale.set(s, lerp(1.12, 1, out3(l)) * s, s);
    }

    // material sweep across the model
    U.uEdge.value = lerp(-10.5, 10.5, mat);
    U.uGlowAmt.value = Math.sin(mat * Math.PI) * 2.4;

    // dusk and lamps
    bg.copy(DAY).lerp(DUSK, lit);
    scene.background.copy(bg);
    scene.fog.color.copy(bg);
    hemi.intensity = lerp(0.75, 0.12, lit);
    sun.intensity = lerp(2.7, 0.25, lit);
    sun.color.set("#ffe7c8").lerp(new THREE.Color("#ff9d5c"), lit);
    scene.environmentIntensity = lerp(0.45, 0.08, lit);
    for (const l of roomLights) l.intensity = lit * l.userData.k * 0.55;
    M.lamp.emissiveIntensity = lit * 2.2;
    M.lampGreen.emissiveIntensity = lit * 0.9;
    M.mirror.emissiveIntensity = lit * 0.9;
    M.smoke.emissiveIntensity = lit * 1.4;
    glass.emissiveIntensity = lit * 0.06;
    glass.opacity = lerp(0.2, 0.6, lit);
    glass.color.copy(GLASS_DAY).lerp(GLASS_DUSK, lit);
    renderer.toneMappingExposure = lerp(1.02, 1.18, lit);

    // camera: low over the table, then above the floating model, then a slow orbit
    ptr.sx += (ptr.x - ptr.sx) * 0.05;
    ptr.sy += (ptr.y - ptr.sy) * 0.05;
    tgt.set(lerp(0.15, 0, rise), lerp(0.2, 1.72, rise) - lit * 0.05, lerp(0.25, 0.05, rise));
    cam.r = lerp(lerp(12.6, 9.6, rise), 8.7, orbit);
    cam.pol = lerp(lerp(1.04, 0.8, rise), 0.9, orbit) + ptr.sy * 0.03;
    cam.az = lerp(lerp(0.26, 0.42, rise), -0.22, orbit) + ptr.sx * 0.06;
    // narrow screens: step back until the model fits
    const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect);
    const need = (aspect < 1 ? lerp(2.75, 2.35, rise) : 2.55) / Math.tan(half);
    const r = Math.max(cam.r, need * (aspect < 1 ? 1 : 0.8));
    camera.position.set(
      tgt.x + r * Math.sin(cam.pol) * Math.sin(cam.az),
      tgt.y + r * Math.cos(cam.pol),
      tgt.z + r * Math.sin(cam.pol) * Math.cos(cam.az),
    );
    camera.lookAt(tgt);
    // wide screens: the model sits opposite the headline (right in LTR, left in RTL)
    const side = rtl ? -1 : 1;
    camera.filmOffset = aspect > 1.15 ? (lerp(-4.2, 0, rise) - lit * 4.1) * side : 0;
    // tall screens: the headline sits on top, so the model drops into the lower part of the frame
    if (aspect < 1) camera.setViewOffset(W, Hh, 0, -Hh * (lerp(0.2, 0.03, rise) + lit * 0.02), W, Hh);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();

    model.updateMatrixWorld(true);
    U.uInv.value.copy(model.matrixWorld).invert();
    const mc = new THREE.Vector3(0, 0.5, 0).applyMatrix4(model.matrixWorld);
    sun.target.position.copy(mc);
    sun.position.copy(mc).add(SUN_OFF);
  }

  function render(now = performance.now()) {
    apply(now);
    renderer.render(scene, camera);
    dirty = false;
  }

  let running = false, raf = 0;
  function loop(now) {
    if (!running) return;
    render(now);
    raf = requestAnimationFrame(loop);
  }
  function play() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
  function pause() { running = false; cancelAnimationFrame(raf); }

  resize();
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  // compile everything up front so the first scroll does not hitch
  pieces.forEach((g) => (g.visible = true));
  renderer.compile(scene, camera);
  pieces.forEach((g) => (g.visible = false));
  render();

  function destroy() {
    pause();
    ro.disconnect();
    if (!reduce && parallaxOn) window.removeEventListener("pointermove", onPointerMove);
    pmrem.dispose();
    renderer.dispose();
  }

  return {
    set progress(v) { p = clamp(v, 0, 1); dirty = true; },
    get progress() { return p; },
    get introDone() { return introT >= 1; },
    intro() { armed = true; },
    phase(v = p) { return activePhases.findIndex((ph) => v >= ph.from && v < ph.to); },
    render, play, pause, resize, destroy,
    get dirty() { return dirty; },
  };
}
