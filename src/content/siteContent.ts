export type Locale = "en" | "ar";

export interface RoomNote {
  type: "before" | "after";
  x: string;
  y: string;
  text: string;
}

export interface ProjectRoom {
  id: string;
  num: string;
  days: number;
  daysLabel: string;
  focus: number;
  ariaLabel: string;
  rangeAriaLabel: string;
  afterSrc: string;
  beforeSrc: string;
  afterAlt: string;
  beforeAlt: string;
  title: string;
  where: string;
  notes: RoomNote[];
}

export interface MaterialSpot {
  x: string;
  y: string;
  name: string;
  src: string;
  use: string;
}

export interface ServiceStep {
  num: string;
  title: string;
  description: string;
}

export interface TierCard {
  kicker: string;
  title: string;
  price: string;
  items: string[];
  time: string;
  main?: boolean;
}

export interface HeroAnimationConfig {
  animationEnabled: boolean;
  scrollHeightVh: number;
  mobileScrollHeightVh: number;
  step1EndPct: number;
  step2EndPct: number;
  step3EndPct: number;
  duskRevealPct: number;
  introDurationSec: number;
  showPhaseCard: boolean;
  showProgressRail: boolean;
  showScrollCue: boolean;
  bobEnabled: boolean;
  pointerParallax: boolean;
}

export const DEFAULT_HERO_ANIMATION: HeroAnimationConfig = {
  animationEnabled: true,
  scrollHeightVh: 560,
  mobileScrollHeightVh: 520,
  step1EndPct: 30,
  step2EndPct: 55,
  step3EndPct: 80,
  duskRevealPct: 90,
  introDurationSec: 1.5,
  showPhaseCard: true,
  showProgressRail: true,
  showScrollCue: true,
  bobEnabled: true,
  pointerParallax: true,
};

export function normalizeHeroAnimation(
  raw?: Partial<HeroAnimationConfig> | null
): HeroAnimationConfig {
  const src = { ...DEFAULT_HERO_ANIMATION, ...(raw || {}) };
  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const step1EndPct = Math.round(clampNum(src.step1EndPct, 10, 60, 30));
  const step2EndPct = Math.round(
    clampNum(src.step2EndPct, step1EndPct + 8, 75, Math.max(step1EndPct + 8, 55))
  );
  const step3EndPct = Math.round(
    clampNum(src.step3EndPct, step2EndPct + 8, 90, Math.max(step2EndPct + 8, 80))
  );
  const duskRevealPct = Math.round(
    clampNum(src.duskRevealPct, step3EndPct + 2, 96, Math.max(step3EndPct + 2, 90))
  );
  return {
    animationEnabled: src.animationEnabled !== false,
    scrollHeightVh: Math.round(clampNum(src.scrollHeightVh, 160, 800, 560)),
    mobileScrollHeightVh: Math.round(clampNum(src.mobileScrollHeightVh, 160, 800, 520)),
    step1EndPct,
    step2EndPct,
    step3EndPct,
    duskRevealPct,
    introDurationSec: Number(clampNum(src.introDurationSec, 0.3, 3.0, 1.5).toFixed(1)),
    showPhaseCard: src.showPhaseCard !== false,
    showProgressRail: src.showProgressRail !== false,
    showScrollCue: src.showScrollCue !== false,
    bobEnabled: src.bobEnabled !== false,
    pointerParallax: src.pointerParallax !== false,
  };
}

export interface SiteContent {
  locale: Locale;
  dir: "ltr" | "rtl";
  meta: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
  };
  loader: {
    text: string;
  };
  nav: {
    brandAria: string;
    sub: string;
    ariaLabel: string;
    links: { href: string; label: string }[];
    langHref: string;
    langCode: "en" | "ar";
    langLabel: string;
    langAria: string;
    cta: string;
  };
  hero: {
    ariaLabel: string;
    eyebrow: string;
    headlineBefore: string;
    headlineEm: string;
    headlineAfter: string;
    lede: string;
    primaryCta: string;
    secondaryCta: string;
    duskEyebrow: string;
    duskBefore: string;
    duskEm: string;
    duskAfter: string;
    caps: [string, string][];
    rail: string[];
    cue: string;
    animation: HeroAnimationConfig;
  };
  about: {
    eyebrow: string;
    statement: string;
    stats: { label: string; count: number }[];
  };
  work: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    note: string;
    beforeTag: string;
    afterTag: string;
    siteDayLabel: string;
    dragHint: string;
    projects: ProjectRoom[];
  };
  services: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    lede: string;
    weekPrefix: string;
    bars: { from: number; to: number; label: string }[];
    steps: ServiceStep[];
  };
  materials: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    lede: string;
    imgAlt: string;
    spots: MaterialSpot[];
  };
  vision: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    mission: string;
    visionQuote: string;
    citeName: string;
    citeRole: string;
    imgAlt: string;
  };
  whyUs: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    tiers: TierCard[];
  };
  clients: {
    quotes: { text: string; author: string; role: string }[];
  };
  contact: {
    eyebrow: string;
    headingLine1: string;
    headingEm: string;
    intro: string;
    details: { label: string; value: string }[];
    form: {
      fullName: string;
      phone: string;
      email: string;
      requestedService: string;
      serviceOptions: string[];
      scopeLegend: string;
      scopeOptions: { value: string; label: string }[];
      detailsLabel: string;
      detailsPlaceholder: string;
      submit: string;
      footNote: string;
      doneMessage: string;
    };
  };
  footer: {
    tagline: string;
    navAria: string;
    links: { href: string; label: string; lang?: string }[];
    copyright: string;
  };
}

export const SITE_CONTENT: Record<Locale, SiteContent> = {
  en: {
    locale: "en",
    dir: "ltr",
    meta: {
      title: "Modern Pillar — Modern touch, timeless feel",
      description:
        "Modern Pillar provides integrated solutions in engineering consultancy, general contracting, finishing, and interior design—helping you turn your vision into reality with quality, functionality, and beauty.",
      ogTitle: "Modern Pillar — Modern touch, timeless feel",
      ogDescription:
        "Integrated solutions in engineering consultancy, general contracting, finishing, and interior design. We turn your vision into reality.",
    },
    loader: {
      text: "We turn your vision into reality",
    },
    nav: {
      brandAria: "Modern Pillar, back to top",
      sub: "Engineering & Interiors",
      ariaLabel: "Primary",
      links: [
        { href: "#about", label: "About" },
        { href: "#work", label: "Work" },
        { href: "#services", label: "Services" },
        { href: "#clients", label: "Clients" },
      ],
      langHref: "/ar",
      langCode: "ar",
      langLabel: "AR",
      langAria: "النسخة العربية",
      cta: "Contact us",
    },
    hero: {
      ariaLabel:
        "Modern Pillar, engineering consultancy, contracting, finishing and interior design",
      eyebrow: "Modern Pillar · Engineering & Interiors",
      headlineBefore: "Modern touch, ",
      headlineEm: "timeless feel",
      headlineAfter: ".",
      lede: "We deliver integrated solutions in engineering consultancy, general contracting, finishing, and interior design—helping you turn your ideas into thoughtful projects that unite quality, functionality, and beauty.",
      primaryCta: "Explore our services",
      secondaryCta: "Contact us",
      duskEyebrow: "From planning and design to execution",
      duskBefore: "We turn vision into ",
      duskEm: "reality",
      duskAfter: ".",
      caps: [
        [
          "Engineering Consultancy",
          "We study project requirements, evaluate practical solutions, and guide planning and design from day one.",
        ],
        [
          "General Contracting",
          "Structured construction execution aligned with your scope, agreed specifications, and close phase coordination.",
        ],
        [
          "Finishing",
          "Carefully selected materials, harmonious details, and finishing tailored to your needs and budget.",
        ],
        [
          "Interior Design",
          "Spaces that unite beauty and practicality through thoughtful layouts, textures, and color palettes.",
        ],
      ],
      rail: ["Consultancy", "Contracting", "Finishing", "Interiors"],
      cue: "Scroll to explore",
      animation: DEFAULT_HERO_ANIMATION,
    },
    about: {
      eyebrow: "About us",
      statement:
        "Modern Pillar is a specialized firm in engineering consultancy, general contracting, finishing, and interior decoration engineering. Over three years in the market, we have developed integrated solutions that combine sound planning, attention to detail, and execution quality—starting by understanding your vision and turning it into a clear, practical plan.",
      stats: [
        { label: "Years in the market", count: 3 },
        { label: "Core engineering services", count: 4 },
        { label: "Featured developments", count: 5 },
        { label: "Partner, concept to keys", count: 1 },
      ],
    },
    work: {
      eyebrow: "Our work · Our projects",
      headingLine1: "Projects that reflect",
      headingEm: "our expertise.",
      note: "We believe quality shows in the details. Explore projects and engineering works linked to Modern Pillar’s presence in the market—scroll each space through its transformation, then drag the line back to compare.",
      beforeTag: "Before",
      afterTag: "After",
      siteDayLabel: "Site day",
      dragHint: "Drag to compare",
      projects: [
        {
          id: "living",
          num: "01",
          days: 98,
          daysLabel: "/ 098",
          focus: 50,
          ariaLabel: "Project 01, Madinaty",
          rangeAriaLabel: "Compare Madinaty living room before and after",
          afterSrc: "living-after",
          beforeSrc: "living-before",
          afterAlt:
            "Madinaty living room after finishing: limewashed walls, fluted walnut wall, curved bouclé sofa, travertine table, and slim steel windows",
          beforeAlt:
            "Madinaty living room before finishing: dated tiles, grilled windows, heavy curtains, laminate wall unit, and worn upholstery",
          title: "Madinaty",
          where: "Madinaty · Finishing & Interior Design · 62 m²",
          notes: [
            { type: "before", x: ".5", y: ".3", text: "Window grilles cut the natural daylight into strips" },
            { type: "before", x: ".13", y: ".1", text: "Damp along the ceiling line" },
            { type: "before", x: ".84", y: ".42", text: "Wall unit consumes four metres of wall" },
            { type: "after", x: ".5", y: ".22", text: "Slim steel windows open the space to daylight" },
            { type: "after", x: ".9", y: ".3", text: "Fluted walnut wall conceals storage and AV" },
            { type: "after", x: ".4", y: ".72", text: "Coffee table cut from one travertine block" },
            { type: "after", x: ".08", y: ".36", text: "Breathable lime plaster for a timeless finish" },
          ],
        },
        {
          id: "kitchen",
          num: "02",
          days: 77,
          daysLabel: "/ 077",
          focus: 50,
          ariaLabel: "Project 02, Capital Towers",
          rangeAriaLabel: "Compare Capital Towers kitchen before and after",
          afterSrc: "kitchen-after",
          beforeSrc: "kitchen-before",
          afterAlt:
            "Capital Towers kitchen after finishing: travertine island with oak stools, fluted oak cabinets, stone backsplash, and terrazzo floor",
          beforeAlt:
            "Capital Towers kitchen before finishing: dated laminate cabinets, dark counter, exposed utilities, stained tiles, and a single tube light",
          title: "Capital Towers",
          where: "New Administrative Capital · Contracting & Finishing · 24 m²",
          notes: [
            { type: "before", x: ".22", y: ".43", text: "Two burners and no free counter" },
            { type: "before", x: ".17", y: ".66", text: "Exposed utilities beneath the hob" },
            { type: "before", x: ".66", y: ".14", text: "One harsh tube light for the whole room" },
            { type: "after", x: ".55", y: ".6", text: "A 3.1 m island in honed travertine" },
            { type: "after", x: ".09", y: ".5", text: "Fluted oak cabinetry, push to open" },
            { type: "after", x: ".9", y: ".38", text: "Oven and pantry integrated into the tall wall" },
            { type: "after", x: ".2", y: ".74", text: "Terrazzo flooring poured on site" },
          ],
        },
        {
          id: "bedroom",
          num: "03",
          days: 56,
          daysLabel: "/ 056",
          focus: 50,
          ariaLabel: "Project 03, City Edge Projects",
          rangeAriaLabel: "Compare City Edge Projects bedroom before and after",
          afterSrc: "bedroom-after",
          beforeSrc: "bedroom-before",
          afterAlt:
            "City Edge Projects bedroom after finishing: channelled linen headboard wall, low oak bed in clay linen, plaster sconces, and olive lounge chair",
          beforeAlt:
            "City Edge Projects bedroom before finishing: peeling paint, bulky dark furniture, freestanding cabinet, and exposed AC piping",
          title: "City Edge Projects",
          where: "City Edge Developments · Interior Design & Decor · 31 m²",
          notes: [
            { type: "before", x: ".7", y: ".2", text: "Exposed AC drain pipe along the bed wall" },
            { type: "before", x: ".16", y: ".38", text: "Bulky cupboard crowding the layout" },
            { type: "before", x: ".5", y: ".05", text: "One bare ceiling bulb" },
            { type: "after", x: ".5", y: ".3", text: "Channelled linen headboard, wall to wall" },
            { type: "after", x: ".22", y: ".46", text: "Plaster sconces with warm dimming" },
            { type: "after", x: ".1", y: ".68", text: "Wardrobes relocated for cleaner flow" },
            { type: "after", x: ".8", y: ".64", text: "Floating walnut shelves with clean lines" },
          ],
        },
        {
          id: "bath",
          num: "04",
          days: 42,
          daysLabel: "/ 042",
          focus: 50,
          ariaLabel: "Project 04, Noor City",
          rangeAriaLabel: "Compare Noor City bathroom before and after",
          afterSrc: "bath-after",
          beforeSrc: "bath-before",
          afterAlt:
            "Noor City bathroom after finishing: seamless microcement, carved stone tub under the window, oak vanity, backlit arched mirror, and fluted glass shower",
          beforeAlt:
            "Noor City bathroom before finishing: dated wall tiles, exposed water heater and plumbing, and a plastic shower curtain",
          title: "Noor City",
          where: "Noor City · Finishing & Stone Works · 14 m²",
          notes: [
            { type: "before", x: ".18", y: ".16", text: "Water heater and plumbing exposed on wall" },
            { type: "before", x: ".48", y: ".76", text: "Unfinished layout with wasted floor area" },
            { type: "before", x: ".84", y: ".44", text: "Curtain divider with no proper floor slope" },
            { type: "after", x: ".1", y: ".26", text: "Backlit arched mirror and oak vanity" },
            { type: "after", x: ".37", y: ".14", text: "Seamless microcement, zero grout lines" },
            { type: "after", x: ".58", y: ".8", text: "Sculptural tub carved from a single stone" },
            { type: "after", x: ".91", y: ".52", text: "Fluted glass walk-in shower enclosure" },
          ],
        },
        {
          id: "study",
          num: "05",
          days: 70,
          daysLabel: "/ 070",
          focus: 50,
          ariaLabel: "Project 05, Celia",
          rangeAriaLabel: "Compare Celia study before and after",
          afterSrc: "study-after",
          beforeSrc: "study-before",
          afterAlt:
            "Celia private study after finishing: olive lacquered bookshelves wrapping a window, oak library ladder, walnut desk, and velvet armchair",
          beforeAlt:
            "Celia room before finishing: cluttered storeroom with boxes, steel cabinet, and unused desk",
          title: "Celia",
          where: "Celia · Decoration Engineering & Joinery · 19 m²",
          notes: [
            { type: "before", x: ".2", y: ".62", text: "Underused space crowded with storage" },
            { type: "before", x: ".4", y: ".07", text: "No balanced task or ambient lighting" },
            { type: "before", x: ".72", y: ".6", text: "Unplanned work corner with poor flow" },
            { type: "after", x: ".13", y: ".48", text: "Oak library ladder on a brass rail" },
            { type: "after", x: ".78", y: ".3", text: "Olive lacquer joinery, seven coats" },
            { type: "after", x: ".46", y: ".84", text: "Walnut desk oriented toward daylight" },
            { type: "after", x: ".86", y: ".72", text: "Dedicated reading chair with task lighting" },
          ],
        },
      ],
    },
    services: {
      eyebrow: "Our services",
      headingLine1: "Integrated solutions",
      headingEm: "for every project.",
      lede: "At Modern Pillar, we offer diverse engineering services to meet project needs from the planning stage all the way through execution and finishing.",
      weekPrefix: "Week",
      bars: [
        { from: 0, to: 4, label: "Consultancy" },
        { from: 4, to: 12, label: "Contracting" },
        { from: 12, to: 17, label: "Finishing" },
        { from: 17, to: 21, label: "Interior Design" },
      ],
      steps: [
        {
          num: "01 · Engineering Consultancy",
          title: "Consultancy",
          description:
            "We provide engineering support and consultancy to help study project requirements, evaluate suitable solutions, and guide planning and design phases according to the nature of each project.",
        },
        {
          num: "02 · General Contracting",
          title: "Contracting",
          description:
            "We provide general contracting and structural construction execution in accordance with the project scope and agreed specifications, with careful coordination of stages and ongoing supervision.",
        },
        {
          num: "03 · Finishing",
          title: "Finishing",
          description:
            "We deliver finishing solutions for diverse projects, focusing on material quality, harmonious details, and alignment with client needs and the agreed budget.",
        },
        {
          num: "04 · Decoration Engineering",
          title: "Interior Design",
          description:
            "We design spaces that unite beauty and practicality through interior design solutions focused on spatial layout, materials, and color palettes tailored to each space and its users.",
        },
      ],
    },
    materials: {
      eyebrow: "Materials & details",
      headingLine1: "Quality shows",
      headingEm: "in the details.",
      lede: "Every finishing and interior design project relies on carefully selected materials, harmonious colors, and lasting craftsmanship suited to each space. Hover or tap a sample.",
      imgAlt:
        "A flat-lay of architectural material samples on limewash plaster: travertine, oak herringbone, walnut, terrazzo, fluted oak, brass, bronze, linen, bouclé, olive lacquer, and clay plaster",
      spots: [
        { x: "16%", y: "27%", name: "Travertine, honed", src: "Natural stone · matte finish", use: "Madinaty living table, Capital Towers island, Noor City tub" },
        { x: "39.6%", y: "28%", name: "Oak herringbone", src: "Engineered oak · hard-wax oil", use: "Madinaty reception & living floor" },
        { x: "61.4%", y: "24%", name: "Black walnut", src: "Natural walnut veneer", use: "Madinaty fluted wall, City Edge shelving" },
        { x: "77%", y: "30%", name: "Terrazzo", src: "Poured on site · 12 mm aggregate", use: "Capital Towers kitchen floor" },
        { x: "13.7%", y: "67%", name: "Fluted oak", src: "Solid oak, CNC-milled", use: "Capital Towers kitchen cabinetry" },
        { x: "61%", y: "47%", name: "Brass & bronze", src: "Brushed architectural hardware", use: "Fixtures, library rails, lighting accents" },
        { x: "32.5%", y: "72%", name: "Woven linen", src: "Heavyweight upholstery textile", use: "City Edge headboard, drapery, soft furnishings" },
        { x: "52%", y: "72.5%", name: "Bouclé", src: "Textured wool & cotton weave", use: "Madinaty living seating" },
        { x: "67.8%", y: "73.6%", name: "Olive lacquer", src: "Multi-coat satin joinery finish", use: "Celia library & study cabinetry" },
        { x: "81.4%", y: "73.6%", name: "Clay plaster", src: "Mineral lime & marble dust", use: "City Edge & Celia feature walls" },
      ],
    },
    vision: {
      eyebrow: "Our vision & mission",
      headingLine1: "Turning ideas into",
      headingEm: "practical reality.",
      mission:
        "Our mission is to provide integrated engineering services that help our clients turn their ideas into practical projects—with dedicated attention to detail and a thoughtful balance between design, functionality, and execution quality.",
      visionQuote:
        "“To be a trusted partner in delivering engineering solutions and executing projects, through our commitment to quality and continuous improvement.”",
      citeName: "Modern Pillar",
      citeRole: "Our Vision",
      imgAlt:
        "An architectural scale model on an oak table surrounded by travertine, walnut, terrazzo, brass, and fabric material samples",
    },
    whyUs: {
      eyebrow: "Why Modern Pillar?",
      headingLine1: "Planning, execution,",
      headingEm: "one standard.",
      tiers: [
        {
          kicker: "01 · Plan & Advise",
          title: "Engineering Consultancy",
          price: "Clarity before work begins",
          items: [
            "Comprehensive study of project requirements",
            "Evaluation of practical engineering solutions",
            "Guidance across planning and design stages",
            "Tailored to the nature of every project",
          ],
          time: "Planning & design",
        },
        {
          kicker: "Why Modern Pillar?",
          title: "Start your project with us",
          price: "Integrated delivery from vision to handover",
          items: [
            "Integrated engineering solutions",
            "Attention to detail and execution quality",
            "Understanding client needs and project requirements",
            "Follow-up across stages within each project’s scope",
          ],
          time: "Let us help you take the right step",
          main: true,
        },
        {
          kicker: "02 · Build & Finish",
          title: "Contracting, Finishing & Decor",
          price: "Quality execution & balanced interiors",
          items: [
            "General contracting and structural works",
            "Phase coordination and execution follow-up",
            "Selected materials aligned with your budget",
            "Functional, aesthetic spatial layouts",
          ],
          time: "Execution & handover",
        },
      ],
    },
    clients: {
      quotes: [
        {
          text: "“At Modern Pillar, we believe that building strong professional relationships with clients and business partners is an essential part of every project’s success and continuity.”",
          author: "Our Clients",
          role: "Partners in Success",
        },
        {
          text: "“We focus on understanding each project’s requirements, delivering the right solutions, and building partnerships rooted in trust, clear communication, and commitment to the agreed scope.”",
          author: "Modern Pillar",
          role: "Long-term Collaboration",
        },
      ],
    },
    contact: {
      eyebrow: "Contact us",
      headingLine1: "Let’s talk about",
      headingEm: "your project.",
      intro:
        "Whether you are planning a new project, need engineering consultancy, or are looking for finishing and interior design solutions, the Modern Pillar team is ready to understand your needs and discuss your project requirements.",
      details: [
        { label: "Phone", value: "[Phone Number]" },
        { label: "Email", value: "[Email Address]" },
        { label: "Address", value: "[Office Address]" },
        { label: "WhatsApp", value: "[WhatsApp Link]" },
        { label: "Social", value: "Facebook · Instagram · LinkedIn" },
      ],
      form: {
        fullName: "Full name",
        phone: "Phone number",
        email: "Email",
        requestedService: "Requested service",
        serviceOptions: [
          "Engineering Consultancy",
          "General Contracting",
          "Finishing",
          "Interior Design & Decoration Engineering",
        ],
        scopeLegend: "Project scope",
        scopeOptions: [
          { value: "consultancy", label: "Consultancy" },
          { value: "contracting", label: "Contracting" },
          { value: "finishing", label: "Finishing" },
          { value: "interior-design", label: "Interior Design" },
          { value: "turnkey", label: "Full Project" },
        ],
        detailsLabel: "Project details",
        detailsPlaceholder: "Tell us about your project requirements, location, and timeline…",
        submit: "Send request",
        footNote: "Modern Pillar · Turning vision into reality",
        doneMessage:
          "Thank you for reaching out. The Modern Pillar team will review your project details and contact you shortly.",
      },
    },
    footer: {
      tagline: "Modern touch, timeless feel · We turn your vision into reality",
      navAria: "Footer",
      links: [
        { href: "#about", label: "About" },
        { href: "#work", label: "Work" },
        { href: "#services", label: "Services" },
        { href: "#clients", label: "Clients" },
        { href: "#enquire", label: "Contact" },
        { href: "/ar", label: "العربية", lang: "ar" },
      ],
      copyright: "© 2026 Modern Pillar",
    },
  },
  ar: {
    locale: "ar",
    dir: "rtl",
    meta: {
      title: "Modern Pillar — لمسة عصرية، إحساس خالد",
      description:
        "في Modern Pillar نقدم حلولًا متكاملة في الاستشارات الهندسية والمقاولات العامة والتشطيبات والتصميم الداخلي، لنساعدك على تحويل أفكارك إلى مشروعات مدروسة تجمع بين الجودة والوظيفة والجمال.",
      ogTitle: "Modern Pillar — لمسة عصرية، إحساس خالد",
      ogDescription:
        "حلول هندسية متكاملة في الاستشارات والمقاولات والتشطيبات والتصميم الداخلي. نساعدك على تحويل رؤيتك إلى واقع.",
    },
    loader: {
      text: "نساعدك على تحويل رؤيتك إلى واقع",
    },
    nav: {
      brandAria: "Modern Pillar، العودة للأعلى",
      sub: "استشارات هندسية وتصميم داخلي",
      ariaLabel: "القائمة الرئيسية",
      links: [
        { href: "#about", label: "من نحن" },
        { href: "#work", label: "أعمالنا" },
        { href: "#services", label: "خدماتنا" },
        { href: "#clients", label: "عملاؤنا" },
      ],
      langHref: "/",
      langCode: "en",
      langLabel: "EN",
      langAria: "English version",
      cta: "تواصل معنا",
    },
    hero: {
      ariaLabel:
        "Modern Pillar للاستشارات الهندسية والمقاولات والتشطيبات والتصميم الداخلي",
      eyebrow: "Modern Pillar · استشارات هندسية ومقاولات وتشطيبات",
      headlineBefore: "لمسة عصرية، ",
      headlineEm: "إحساس خالد",
      headlineAfter: ".",
      lede: "في Modern Pillar، نقدم حلولًا متكاملة في الاستشارات الهندسية والمقاولات العامة والتشطيبات والتصميم الداخلي، لنساعدك على تحويل أفكارك إلى مشروعات مدروسة تجمع بين الجودة والوظيفة والجمال.",
      primaryCta: "اكتشف خدماتنا",
      secondaryCta: "تواصل معنا",
      duskEyebrow: "من التخطيط والتصميم إلى التنفيذ",
      duskBefore: "نحوّل رؤيتك إلى ",
      duskEm: "واقع",
      duskAfter: ".",
      caps: [
        [
          "الاستشارات الهندسية",
          "نقدم الدعم والاستشارات الهندسية لدراسة متطلبات المشروع، وتقييم الحلول المناسبة، وتوجيه مراحل التخطيط والتصميم.",
        ],
        [
          "المقاولات العامة",
          "تنفيذ الأعمال الإنشائية والمقاولات العامة وفقًا لنطاق المشروع والمواصفات المتفق عليها مع متابعة دقيقة للتنفيذ.",
        ],
        [
          "التشطيبات",
          "نقدم حلول التشطيبات للمشروعات المختلفة، مع الاهتمام بجودة الخامات وتناسق التفاصيل ومراعاة الميزانية المحددة.",
        ],
        [
          "التصميم الداخلي",
          "نصمم مساحات تجمع بين الجمال والعملية عبر توزيع مدروس للمساحات واختيار الخامات والألوان.",
        ],
      ],
      rail: ["الاستشارات", "المقاولات", "التشطيبات", "التصميم"],
      cue: "مرّر للاستكشاف",
      animation: DEFAULT_HERO_ANIMATION,
    },
    about: {
      eyebrow: "من نحن",
      statement:
        "Modern Pillar مكتب متخصص في الاستشارات الهندسية والمقاولات العامة والتشطيبات وهندسة الديكور، نسعى إلى تقديم حلول متكاملة تساعد عملاءنا على تنفيذ مشروعاتهم وفقًا لاحتياجاتهم وتطلعاتهم. على مدار 3 سنوات من التواجد في السوق، عملنا على تقديم حلول هندسية تجمع بين التخطيط الجيد والاهتمام بالتفاصيل وجودة التنفيذ، انطلاقًا من فهم رؤية العميل وتحويلها إلى خطة واضحة وحلول عملية.",
      stats: [
        { label: "سنوات من التواجد في السوق", count: 3 },
        { label: "خدمات هندسية متكاملة", count: 4 },
        { label: "مشروعات بارزة", count: 5 },
        { label: "شريك موثوق للتنفيذ", count: 1 },
      ],
    },
    work: {
      eyebrow: "أعمالنا · من مشروعاتنا",
      headingLine1: "مشروعات تعكس",
      headingEm: "خبرتنا الهندسية.",
      note: "نؤمن بأن جودة العمل تظهر في التفاصيل. نستعرض من خلال أعمالنا نماذج من المشروعات والإنشاءات الهندسية المرتبطة بتواجد Modern Pillar في السوق — مرّر كل مساحة لاستكشاف التحوّل ثم اسحب الخط للمقارنة.",
      beforeTag: "قبل",
      afterTag: "بعد",
      siteDayLabel: "يوم العمل",
      dragHint: "اسحب للمقارنة",
      projects: [
        {
          id: "living",
          num: "01",
          days: 98,
          daysLabel: "/ 098",
          focus: 50,
          ariaLabel: "مشروع 01، مدينتي",
          rangeAriaLabel: "قارن بين قبل وبعد لمشروع مدينتي",
          afterSrc: "living-after",
          beforeSrc: "living-before",
          afterAlt:
            "غرفة معيشة في مدينتي بعد التشطيب: دهانات طبيعية وتجاليد خشب جوز وأريكة بوكليه وطاولة ترافرتين ونوافذ حديثة",
          beforeAlt:
            "غرفة المعيشة قبل التشطيب: أرضيات قديمة ونوافذ بشبكات حديدية ووحدة حائط تقليدية",
          title: "مدينتي",
          where: "مدينتي · تشطيبات وتصميم داخلي · 62 م²",
          notes: [
            { type: "before", x: ".5", y: ".3", text: "شبكات النوافذ تحجب الإضاءة الطبيعية" },
            { type: "before", x: ".13", y: ".1", text: "آثار رطوبة على طول خط السقف" },
            { type: "before", x: ".84", y: ".42", text: "وحدة حائط قديمة تشغل أربعة أمتار" },
            { type: "after", x: ".5", y: ".22", text: "نوافذ رفيعة تفتح المساحة للضوء الطبيعي" },
            { type: "after", x: ".9", y: ".3", text: "تجاليد خشب الجوز تخفي التخزين والأجهزة" },
            { type: "after", x: ".4", y: ".72", text: "طاولة قهوة من قطعة حجر ترافرتين واحدة" },
            { type: "after", x: ".08", y: ".36", text: "دهانات جيرية طبيعية بلمسة خالدة" },
          ],
        },
        {
          id: "kitchen",
          num: "02",
          days: 77,
          daysLabel: "/ 077",
          focus: 50,
          ariaLabel: "مشروع 02، أبراج العاصمة",
          rangeAriaLabel: "قارن بين قبل وبعد لمشروع أبراج العاصمة",
          afterSrc: "kitchen-after",
          beforeSrc: "kitchen-before",
          afterAlt:
            "مطبخ في أبراج العاصمة بعد التشطيب: جزيرة ترافرتين وخزائن بلوط مضلعة وأرضية تيرازو",
          beforeAlt:
            "المطبخ قبل التشطيب: خزائن قديمة وتوصيلات مكشوفة وإضاءة غير متوازنة",
          title: "أبراج العاصمة",
          where: "العاصمة الإدارية الجديدة · مقاولات وتشطيبات · 24 م²",
          notes: [
            { type: "before", x: ".22", y: ".43", text: "مساحة عمل محدودة دون سطح كافٍ" },
            { type: "before", x: ".17", y: ".66", text: "توصيلات مكشوفة أسفل الموقد" },
            { type: "before", x: ".66", y: ".14", text: "إضاءة واحدة غير متوازنة للغرفة بالكامل" },
            { type: "after", x: ".55", y: ".6", text: "جزيرة بطول 3.1 م من الترافرتين المصقول" },
            { type: "after", x: ".09", y: ".5", text: "خزائن بلوط مضلعة تعمل بالضغط" },
            { type: "after", x: ".9", y: ".38", text: "دمج الفرن والتخزين داخل الحائط بالكامل" },
            { type: "after", x: ".2", y: ".74", text: "أرضية تيرازو مصبوبة في الموقع" },
          ],
        },
        {
          id: "bedroom",
          num: "03",
          days: 56,
          daysLabel: "/ 056",
          focus: 50,
          ariaLabel: "مشروع 03، مشروعات City Edge",
          rangeAriaLabel: "قارن بين قبل وبعد لمشروعات City Edge",
          afterSrc: "bedroom-after",
          beforeSrc: "bedroom-before",
          afterAlt:
            "غرفة نوم في مشروعات City Edge بعد التشطيب: خلفية سرير من الكتان المبطن وإضاءة جدارية دافئة",
          beforeAlt:
            "غرفة النوم قبل التشطيب: دهانات متقشرة وتمديدات تكييف ظاهرة وأثاث مزدحم",
          title: "مشروعات City Edge",
          where: "مشروعات City Edge · تصميم داخلي وديكور · 31 م²",
          notes: [
            { type: "before", x: ".7", y: ".2", text: "تمديدات صرف التكييف ظاهرة على الحائط" },
            { type: "before", x: ".16", y: ".38", text: "دولاب ضخم يضيّق حركة الغرفة" },
            { type: "before", x: ".5", y: ".05", text: "إضاءة سقف تقليدية واحدة" },
            { type: "after", x: ".5", y: ".3", text: "خلفية سرير من الكتان بطول الحائط" },
            { type: "after", x: ".22", y: ".46", text: "وحدات إضاءة جدارية دافئة قابلة للتعتيم" },
            { type: "after", x: ".1", y: ".68", text: "إعادة توزيع التخزين لانسيابية أفضل" },
            { type: "after", x: ".8", y: ".64", text: "أرفف جوز معلقة بخطوط نظيفة" },
          ],
        },
        {
          id: "bath",
          num: "04",
          days: 42,
          daysLabel: "/ 042",
          focus: 50,
          ariaLabel: "مشروع 04، مدينة نور",
          rangeAriaLabel: "قارن بين قبل وبعد لمشروع مدينة نور",
          afterSrc: "bath-after",
          beforeSrc: "bath-before",
          afterAlt:
            "حمام في مدينة نور بعد التشطيب: ميكروسمنت متجانس وحوض حجري ومرآة مقوسة بإضاءة خلفية وكابينة زجاج مضلع",
          beforeAlt:
            "الحمام قبل التشطيب: سيراميك قديم وسخان وتمديدات سباكة مكشوفة",
          title: "مدينة نور",
          where: "مدينة نور · تشطيبات وأعمال حجر · 14 م²",
          notes: [
            { type: "before", x: ".18", y: ".16", text: "سخان وتمديدات سباكة مكشوفة على الحائط" },
            { type: "before", x: ".48", y: ".76", text: "توزيع غير مستغل لمساحة الأرضية" },
            { type: "before", x: ".84", y: ".44", text: "ستارة دش دون ميول صرف مناسبة" },
            { type: "after", x: ".1", y: ".26", text: "مرآة مقوسة بإضاءة خلفية ووحدة بلوط" },
            { type: "after", x: ".37", y: ".14", text: "ميكروسمنت متجانس دون فواصل لحام" },
            { type: "after", x: ".58", y: ".8", text: "حوض استحمام منحوت من قطعة حجر واحدة" },
            { type: "after", x: ".91", y: ".52", text: "كابينة استحمام من الزجاج المضلع" },
          ],
        },
        {
          id: "study",
          num: "05",
          days: 70,
          daysLabel: "/ 070",
          focus: 50,
          ariaLabel: "مشروع 05، سيليا",
          rangeAriaLabel: "قارن بين قبل وبعد لمشروع سيليا",
          afterSrc: "study-after",
          beforeSrc: "study-before",
          afterAlt:
            "مكتبة ومكتب خاص في سيليا بعد التشطيب: أرفف مطلية باللون الزيتوني وسلم بلوط ومكتب من خشب الجوز",
          beforeAlt:
            "الغرفة قبل التشطيب: مساحة تخزين مزدحمة غير مستغلة دون إضاءة مناسبة",
          title: "سيليا",
          where: "سيليا · هندسة الديكور والتجاليد الخشبية · 19 م²",
          notes: [
            { type: "before", x: ".2", y: ".62", text: "مساحة غير مستغلة مزدحمة بالتخزين" },
            { type: "before", x: ".4", y: ".07", text: "غياب الإضاءة الموجهة للقراءة والعمل" },
            { type: "before", x: ".72", y: ".6", text: "ركن عمل غير مدروس التوزيع" },
            { type: "after", x: ".13", y: ".48", text: "سلم مكتبة من البلوط على قضيب نحاسي" },
            { type: "after", x: ".78", y: ".3", text: "تجاليد ومكتبة مدهونة لاكيه زيتوني فاخر" },
            { type: "after", x: ".46", y: ".84", text: "مكتب من خشب الجوز باتجاه الإضاءة الطبيعية" },
            { type: "after", x: ".86", y: ".72", text: "ركن قراءة مريح مع إضاءة مخصصة" },
          ],
        },
      ],
    },
    services: {
      eyebrow: "خدماتنا",
      headingLine1: "حلول هندسية متكاملة",
      headingEm: "لمختلف المشروعات.",
      lede: "في Modern Pillar، نقدم خدمات هندسية متنوعة لتلبية احتياجات المشروعات من مرحلة التخطيط وحتى التنفيذ والتشطيب.",
      weekPrefix: "الأسبوع",
      bars: [
        { from: 0, to: 4, label: "الاستشارات الهندسية" },
        { from: 4, to: 12, label: "المقاولات العامة" },
        { from: 12, to: 17, label: "التشطيبات" },
        { from: 17, to: 21, label: "التصميم الداخلي" },
      ],
      steps: [
        {
          num: "01 · الاستشارات الهندسية",
          title: "الاستشارات الهندسية",
          description:
            "نقدم الدعم والاستشارات الهندسية للمساعدة في دراسة متطلبات المشروع، وتقييم الحلول المناسبة، وتوجيه مراحل التخطيط والتصميم وفقًا لطبيعة كل مشروع.",
        },
        {
          num: "02 · المقاولات العامة",
          title: "المقاولات العامة",
          description:
            "نقدم خدمات المقاولات العامة وتنفيذ الأعمال الإنشائية وفقًا لنطاق المشروع والمواصفات المتفق عليها، مع الاهتمام بتنسيق مراحل العمل ومتابعة التنفيذ.",
        },
        {
          num: "03 · التشطيبات",
          title: "التشطيبات",
          description:
            "نقدم حلول التشطيبات للمشروعات المختلفة، مع الاهتمام بجودة الخامات وتناسق التفاصيل ومراعاة احتياجات العميل والميزانية المحددة.",
        },
        {
          num: "04 · هندسة الديكور",
          title: "التصميم الداخلي",
          description:
            "نصمم مساحات تجمع بين الجمال والعملية، من خلال حلول للتصميم الداخلي تهتم بتوزيع المساحات واختيار الخامات والألوان بما يتناسب مع طبيعة المكان واحتياجات المستخدمين.",
        },
      ],
    },
    materials: {
      eyebrow: "الخامات والتفاصيل",
      headingLine1: "جودة العمل تظهر",
      headingEm: "في التفاصيل.",
      lede: "نحرص في كل مشروع على اختيار خامات وألوان متناسقة تجمع بين الجودة والعملية وتناسب طبيعة المكان واحتياجات مستخدميه. مرّر أو اضغط على أي عينة.",
      imgAlt:
        "لوحة عينات خامات تشطيب وديكور: ترافرتين وبلوط وجوز وتيرازو ونحاس وكتان وبوكليه ولاكيه زيتوني ودهانات جيرية",
      spots: [
        { x: "16%", y: "27%", name: "ترافرتين مصقول", src: "حجر طبيعي · تشطيب مطفي", use: "مدينتي، أبراج العاصمة، ومدينة نور" },
        { x: "39.6%", y: "28%", name: "باركيه بلوط هيرنجبون", src: "خشب بلوط طبيعي معالج", use: "أرضيات الاستقبال والمعيشة في مدينتي" },
        { x: "61.4%", y: "24%", name: "خشب جوز طبيعي", src: "قشرة جوز فاخرة", use: "تجاليد مدينتي وأرفف مشروعات City Edge" },
        { x: "77%", y: "30%", name: "تيرازو مصبوب", src: "تنفيذ موقعي · حصى 12 مم", use: "أرضية مطبخ أبراج العاصمة" },
        { x: "13.7%", y: "67%", name: "بلوط مضلع", src: "خشب بلوط صلب بتشكيل دقيق", use: "وحدات مطبخ أبراج العاصمة" },
        { x: "61%", y: "47%", name: "نحاس وبرونز", src: "إكسسوارات معمارية مصقولة", use: "الخلاطات والقضبان ووحدات الإضاءة" },
        { x: "32.5%", y: "72%", name: "كتان طبيعي", src: "نسيج تنجيد عالي الكثافة", use: "خلفيات الأسرة والستائر في مشروعات City Edge" },
        { x: "52%", y: "72.5%", name: "قماش بوكليه", src: "نسيج صوف وقطن بارز", use: "أثاث غرفة المعيشة في مدينتي" },
        { x: "67.8%", y: "73.6%", name: "لاكيه زيتوني", src: "دهان ساتان متعدد الطبقات", use: "مكتبة وتجاليد مشروع سيليا" },
        { x: "81.4%", y: "73.6%", name: "دهان جيري طبيعي", src: "خليط جير وبودرة رخام", use: "حوائط مشروعات City Edge وسيليا" },
      ],
    },
    vision: {
      eyebrow: "رؤيتنا ورسالتنا",
      headingLine1: "نحوّل الأفكار إلى",
      headingEm: "مشروعات عملية.",
      mission:
        "تتمثل رسالتنا في تقديم خدمات هندسية متكاملة تساعد عملاءنا على تحويل أفكارهم إلى مشروعات عملية، مع الاهتمام بالتفاصيل وتحقيق التوازن بين التصميم والوظيفة وجودة التنفيذ.",
      visionQuote:
        "«أن نكون شريكًا موثوقًا في تقديم الحلول الهندسية وتنفيذ المشروعات، من خلال الالتزام بالجودة والتطوير المستمر.»",
      citeName: "Modern Pillar",
      citeRole: "رؤيتنا",
      imgAlt:
        "نموذج معماري أبيض على طاولة مكتب هندسي محاط بعينات الترافرتين والجوز والتيرازو والنحاس والأقمشة",
    },
    whyUs: {
      eyebrow: "لماذا Modern Pillar؟",
      headingLine1: "تخطيط متقن وتنفيذ",
      headingEm: "بمعيار واحد.",
      tiers: [
        {
          kicker: "01 · التخطيط والاستشارة",
          title: "الاستشارات الهندسية",
          price: "وضوح كامل قبل بدء التنفيذ",
          items: [
            "دراسة شاملة لمتطلبات المشروع",
            "تقييم الحلول الهندسية المناسبة",
            "توجيه مراحل التخطيط والتصميم",
            "حلول تناسب طبيعة كل مشروع",
          ],
          time: "مرحلة التخطيط والتصميم",
        },
        {
          kicker: "لماذا Modern Pillar؟",
          title: "ابدأ مشروعك معنا",
          price: "حلول متكاملة من الرؤية وحتى التسليم",
          items: [
            "حلول هندسية متكاملة",
            "اهتمام بالتفاصيل وجودة التنفيذ",
            "فهم احتياجات العملاء ومتطلبات المشروعات",
            "متابعة مراحل العمل وفقًا لنطاق كل مشروع",
          ],
          time: "دعنا نساعدك في اتخاذ الخطوة الصحيحة",
          main: true,
        },
        {
          kicker: "02 · التنفيذ والتشطيب",
          title: "المقاولات والتشطيبات والديكور",
          price: "جودة تنفيذ وتصميم متوازن",
          items: [
            "أعمال المقاولات العامة والإنشاءات",
            "تنسيق مراحل العمل ومتابعة التنفيذ",
            "خامات متناسقة تراعي الميزانية المحددة",
            "توزيع مدروس يجمع الجمال والعملية",
          ],
          time: "التنفيذ والتسليم",
        },
      ],
    },
    clients: {
      quotes: [
        {
          text: "«نؤمن في Modern Pillar بأن بناء علاقات مهنية قوية مع العملاء وشركاء العمل يمثل جزءًا أساسيًا من نجاح المشروعات واستمراريتها.»",
          author: "عملاؤنا",
          role: "شركاء النجاح",
        },
        {
          text: "«نحرص على فهم متطلبات كل مشروع، وتقديم الحلول المناسبة، والعمل على بناء علاقات قائمة على الثقة والتواصل الواضح والالتزام بنطاق العمل المتفق عليه.»",
          author: "Modern Pillar",
          role: "شراكات تدعم النجاح",
        },
      ],
    },
    contact: {
      eyebrow: "تواصل معنا",
      headingLine1: "لنتحدث عن",
      headingEm: "مشروعك.",
      intro:
        "سواء كنت تخطط لإنشاء مشروع جديد، أو تحتاج إلى استشارات هندسية، أو تبحث عن حلول للتشطيبات والتصميم الداخلي، فإن فريق Modern Pillar جاهز للتعرف على احتياجاتك ومناقشة متطلبات مشروعك.",
      details: [
        { label: "الهاتف", value: "[رقم الهاتف]" },
        { label: "البريد", value: "[البريد الإلكتروني]" },
        { label: "العنوان", value: "[عنوان المكتب]" },
        { label: "واتساب", value: "[رابط واتساب]" },
        { label: "التواصل", value: "Facebook · Instagram · LinkedIn" },
      ],
      form: {
        fullName: "الاسم بالكامل",
        phone: "رقم الهاتف",
        email: "البريد الإلكتروني",
        requestedService: "نوع الخدمة المطلوبة",
        serviceOptions: [
          "الاستشارات الهندسية",
          "المقاولات العامة",
          "التشطيبات",
          "هندسة الديكور والتصميم الداخلي",
        ],
        scopeLegend: "نطاق المشروع",
        scopeOptions: [
          { value: "consultancy", label: "استشارات هندسية" },
          { value: "contracting", label: "مقاولات عامة" },
          { value: "finishing", label: "تشطيبات" },
          { value: "interior-design", label: "تصميم داخلي" },
          { value: "turnkey", label: "مشروع متكامل" },
        ],
        detailsLabel: "تفاصيل المشروع",
        detailsPlaceholder: "شاركنا تفاصيل مشروعك، الموقع، والخدمات المطلوبة…",
        submit: "أرسل طلبك",
        footNote: "Modern Pillar — نساعدك على تحويل رؤيتك إلى واقع",
        doneMessage:
          "شكرًا لتواصلك معنا. سيقوم فريق Modern Pillar بمراجعة تفاصيل مشروعك والتواصل معك في أقرب وقت.",
      },
    },
    footer: {
      tagline: "Modern Pillar — نساعدك على تحويل رؤيتك إلى واقع.",
      navAria: "روابط التذييل",
      links: [
        { href: "#about", label: "من نحن" },
        { href: "#work", label: "أعمالنا" },
        { href: "#services", label: "خدماتنا" },
        { href: "#clients", label: "عملاؤنا" },
        { href: "#enquire", label: "تواصل معنا" },
        { href: "/", label: "English", lang: "en" },
      ],
      copyright: "© 2026 Modern Pillar",
    },
  },
};
