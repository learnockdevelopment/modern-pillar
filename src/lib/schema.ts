import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "./db";
import { SITE_CONTENT, type Locale } from "@/content/siteContent";

const SCHEMA_VERSION = 7;

export const DEFAULT_LOGO_MARK_SIZE = 30;

declare global {
  // eslint-disable-next-line no-var
  var __mpDbReadyPromise: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __mpDbReadyVersion: number | undefined;
}

export const DEFAULT_THEME = {
  bg: "#f3f2ee",
  bg2: "#e7e6e0",
  paper: "#faf9f6",
  ink: "#2a2e32",
  ink2: "#555b61",
  ink3: "#7d848b",
  gold: "#f9cc04",
  goldDeep: "#f2b807",
  goldBright: "#ffdf00",
  goldInk: "#b88600",
  night: "#1e2124",
  cream: "#f5f4f0",
};

export const DEFAULT_CONTACT_DETAILS = {
  phone: "[Phone Number]",
  email: "[Email Address]",
  addressEn: "[Office Address]",
  addressAr: "[عنوان المكتب]",
  whatsapp: "[WhatsApp Link]",
  facebook: "",
  instagram: "",
  linkedin: "",
  notifyEmail: process.env.SMTP_USER || "",
};

export const DEFAULT_FONTS = {
  brandFontUrl: "",
  titleFontUrl: "",
  subtitleFontUrl: "",
  descriptionFontUrl: "",
  bodyFontUrl: "",
};

async function initSchemaAndSeed(): Promise<void> {
  await dbExecute(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      brand_name VARCHAR(120) NOT NULL DEFAULT 'MODERN PILLAR',
      logo_url VARCHAR(512) NOT NULL DEFAULT '/media/logo.png',
      logo_mark_url VARCHAR(512) NOT NULL DEFAULT '/media/logo-mark.png',
      logo_mark_size INT UNSIGNED NOT NULL DEFAULT 30,
      studio_image_url VARCHAR(512) NOT NULL DEFAULT '/media/studio/studio.webp',
      materials_image_url VARCHAR(512) NOT NULL DEFAULT '/media/studio/materials.webp',
      theme_json LONGTEXT NOT NULL,
      contact_json LONGTEXT NOT NULL,
      fonts_json LONGTEXT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS site_sections (
      locale ENUM('en', 'ar') NOT NULL,
      section_key VARCHAR(64) NOT NULL,
      content_json LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (locale, section_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS projects (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(100) NOT NULL UNIQUE,
      sort_order INT NOT NULL DEFAULT 0,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      days INT NOT NULL DEFAULT 60,
      focus INT NOT NULL DEFAULT 50,
      before_image_url VARCHAR(512) NOT NULL,
      after_image_url VARCHAR(512) NOT NULL,
      title_en VARCHAR(200) NOT NULL,
      title_ar VARCHAR(200) NOT NULL,
      where_en VARCHAR(300) NOT NULL,
      where_ar VARCHAR(300) NOT NULL,
      before_alt_en VARCHAR(400) NOT NULL DEFAULT '',
      before_alt_ar VARCHAR(400) NOT NULL DEFAULT '',
      after_alt_en VARCHAR(400) NOT NULL DEFAULT '',
      after_alt_ar VARCHAR(400) NOT NULL DEFAULT '',
      notes_en_json LONGTEXT NOT NULL,
      notes_ar_json LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_projects_sort (is_published, sort_order, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS material_spots (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      pos_x VARCHAR(16) NOT NULL,
      pos_y VARCHAR(16) NOT NULL,
      name_en VARCHAR(200) NOT NULL,
      name_ar VARCHAR(200) NOT NULL,
      src_en VARCHAR(250) NOT NULL,
      src_ar VARCHAR(250) NOT NULL,
      use_en VARCHAR(300) NOT NULL,
      use_ar VARCHAR(300) NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_spots_sort (sort_order, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(200) NOT NULL,
      phone VARCHAR(80) NOT NULL DEFAULT '',
      email VARCHAR(200) NOT NULL,
      service VARCHAR(200) NOT NULL DEFAULT '',
      scopes_json TEXT NOT NULL,
      details TEXT NOT NULL,
      locale VARCHAR(8) NOT NULL DEFAULT 'en',
      status ENUM('new', 'contacted', 'archived') NOT NULL DEFAULT 'new',
      ip_hash VARCHAR(64) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_enquiries_status (status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(200) NOT NULL UNIQUE,
      name VARCHAR(160) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'admin',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id CHAR(64) NOT NULL PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_sessions_user (user_id),
      INDEX idx_sessions_exp (expires_at),
      CONSTRAINT fk_sessions_user FOREIGN KEY (user_id)
        REFERENCES admin_users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS media_assets (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      url VARCHAR(512) NOT NULL UNIQUE,
      r2_key VARCHAR(512) NOT NULL DEFAULT '',
      sha256 CHAR(64) NOT NULL DEFAULT '',
      original_name VARCHAR(255) NOT NULL,
      folder VARCHAR(48) NOT NULL DEFAULT 'general',
      mime_type VARCHAR(80) NOT NULL DEFAULT 'image/webp',
      size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
      alt_text VARCHAR(300) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_media_sha256 (sha256),
      INDEX idx_media_folder (folder, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS site_visits (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      visitor_hash CHAR(64) NOT NULL,
      session_id VARCHAR(64) NOT NULL DEFAULT '',
      path VARCHAR(255) NOT NULL DEFAULT '/',
      locale VARCHAR(8) NOT NULL DEFAULT 'en',
      referrer_host VARCHAR(160) NOT NULL DEFAULT 'Direct',
      utm_source VARCHAR(100) NOT NULL DEFAULT '',
      utm_medium VARCHAR(100) NOT NULL DEFAULT '',
      utm_campaign VARCHAR(120) NOT NULL DEFAULT '',
      device_type ENUM('desktop', 'mobile', 'tablet', 'bot') NOT NULL DEFAULT 'desktop',
      browser VARCHAR(64) NOT NULL DEFAULT 'Other',
      os VARCHAR(64) NOT NULL DEFAULT 'Other',
      country VARCHAR(64) NOT NULL DEFAULT 'Unknown',
      city VARCHAR(100) NOT NULL DEFAULT '',
      screen_size VARCHAR(32) NOT NULL DEFAULT '',
      duration_sec INT UNSIGNED NOT NULL DEFAULT 0,
      max_scroll_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_visits_created (created_at),
      INDEX idx_visits_visitor (visitor_hash, created_at),
      INDEX idx_visits_path (path, created_at),
      INDEX idx_visits_locale (locale, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Ensure fonts_json column exists on pre-existing site_settings tables
  const fontCol = await dbQuery<RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'fonts_json'
     LIMIT 1`
  );
  if (fontCol.length === 0) {
    await dbExecute(`ALTER TABLE site_settings ADD COLUMN fonts_json LONGTEXT NULL`);
  }

  // Ensure logo_mark_size column exists on pre-existing site_settings tables
  const logoSizeCol = await dbQuery<RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'logo_mark_size'
     LIMIT 1`
  );
  if (logoSizeCol.length === 0) {
    await dbExecute(
      `ALTER TABLE site_settings ADD COLUMN logo_mark_size INT UNSIGNED NOT NULL DEFAULT 30`
    );
  }

  // Seed site_settings if empty
  const settingsRows = await dbQuery<RowDataPacket[]>(
    "SELECT id FROM site_settings WHERE id = 1 LIMIT 1"
  );
  if (settingsRows.length === 0) {
    await dbExecute(
      `INSERT INTO site_settings
        (id, brand_name, logo_url, logo_mark_url, logo_mark_size, studio_image_url, materials_image_url, theme_json, contact_json, fonts_json)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "MODERN PILLAR",
        "/media/logo.png",
        "/media/logo-mark.png",
        DEFAULT_LOGO_MARK_SIZE,
        "/media/studio/studio.webp",
        "/media/studio/materials.webp",
        JSON.stringify(DEFAULT_THEME),
        JSON.stringify(DEFAULT_CONTACT_DETAILS),
        JSON.stringify(DEFAULT_FONTS),
      ]
    );
  }

  // Migrate old notifyEmail if still pointing to partnership@learnock.com
  const contactRows = await dbQuery<RowDataPacket[]>(
    "SELECT contact_json FROM site_settings WHERE id = 1 LIMIT 1"
  );
  if (contactRows[0]?.contact_json) {
    try {
      const parsed = JSON.parse(String(contactRows[0].contact_json)) as Record<string, unknown>;
      const envMail = process.env.SMTP_USER || "info@modernpillar.net";
      if (!parsed.notifyEmail || parsed.notifyEmail === "partnership@learnock.com") {
        parsed.notifyEmail = envMail;
        await dbExecute("UPDATE site_settings SET contact_json = ? WHERE id = 1", [
          JSON.stringify(parsed),
        ]);
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // Seed site_sections per locale if missing
  for (const locale of ["en", "ar"] as Locale[]) {
    const c = SITE_CONTENT[locale];
    const sections: Record<string, unknown> = {
      meta: c.meta,
      nav: { ...c.nav, loaderText: c.loader.text },
      hero: c.hero,
      about: c.about,
      work_header: {
        eyebrow: c.work.eyebrow,
        headingLine1: c.work.headingLine1,
        headingEm: c.work.headingEm,
        note: c.work.note,
        beforeTag: c.work.beforeTag,
        afterTag: c.work.afterTag,
        siteDayLabel: c.work.siteDayLabel,
        dragHint: c.work.dragHint,
      },
      services: c.services,
      materials_header: {
        eyebrow: c.materials.eyebrow,
        headingLine1: c.materials.headingLine1,
        headingEm: c.materials.headingEm,
        lede: c.materials.lede,
        imgAlt: c.materials.imgAlt,
      },
      vision: c.vision,
      why_us: c.whyUs,
      clients: c.clients,
      contact_copy: {
        eyebrow: c.contact.eyebrow,
        headingLine1: c.contact.headingLine1,
        headingEm: c.contact.headingEm,
        intro: c.contact.intro,
        form: c.contact.form,
      },
      footer: c.footer,
    };

    for (const [key, value] of Object.entries(sections)) {
      await dbExecute(
        `INSERT IGNORE INTO site_sections (locale, section_key, content_json)
         VALUES (?, ?, ?)`,
        [locale, key, JSON.stringify(value)]
      );
    }
  }

  // Migrate default EN navbar language switcher label from "عربي" to "AR"
  const enNavRows = await dbQuery<RowDataPacket[]>(
    "SELECT content_json FROM site_sections WHERE locale = 'en' AND section_key = 'nav' LIMIT 1"
  );
  if (enNavRows[0]?.content_json) {
    try {
      const parsed = JSON.parse(String(enNavRows[0].content_json)) as Record<string, unknown>;
      if (parsed.langLabel === "عربي") {
        parsed.langLabel = "AR";
        await dbExecute(
          "UPDATE site_sections SET content_json = ? WHERE locale = 'en' AND section_key = 'nav'",
          [JSON.stringify(parsed)]
        );
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // Remove language switcher link from footer links in existing DB rows
  const footerRows = await dbQuery<RowDataPacket[]>(
    "SELECT locale, content_json FROM site_sections WHERE section_key = 'footer'"
  );
  for (const row of footerRows) {
    if (!row.content_json) continue;
    try {
      const parsed = JSON.parse(String(row.content_json)) as {
        links?: Array<{ href?: string; lang?: string; label?: string }>;
      };
      if (Array.isArray(parsed.links)) {
        const filtered = parsed.links.filter(
          (l) => l.href !== "/ar" && !(l.href === "/" && l.lang === "en")
        );
        if (filtered.length !== parsed.links.length) {
          parsed.links = filtered;
          await dbExecute(
            "UPDATE site_sections SET content_json = ? WHERE locale = ? AND section_key = 'footer'",
            [JSON.stringify(parsed), String(row.locale)]
          );
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // Seed projects if empty
  const projCount = await dbQuery<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM projects"
  );
  if (Number(projCount[0]?.cnt ?? 0) === 0) {
    const enProjects = SITE_CONTENT.en.work.projects;
    const arProjects = SITE_CONTENT.ar.work.projects;
    for (let i = 0; i < enProjects.length; i++) {
      const enP = enProjects[i];
      const arP = arProjects[i];
      await dbExecute(
        `INSERT INTO projects
          (slug, sort_order, is_published, days, focus, before_image_url, after_image_url,
           title_en, title_ar, where_en, where_ar,
           before_alt_en, before_alt_ar, after_alt_en, after_alt_ar,
           notes_en_json, notes_ar_json)
         VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          enP.id,
          i + 1,
          enP.days,
          enP.focus,
          `/media/rooms/${enP.beforeSrc}.webp`,
          `/media/rooms/${enP.afterSrc}.webp`,
          enP.title,
          arP.title,
          enP.where,
          arP.where,
          enP.beforeAlt,
          arP.beforeAlt,
          enP.afterAlt,
          arP.afterAlt,
          JSON.stringify(enP.notes),
          JSON.stringify(arP.notes),
        ]
      );
    }
  }

  // Seed material_spots if empty
  const spotCount = await dbQuery<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM material_spots"
  );
  if (Number(spotCount[0]?.cnt ?? 0) === 0) {
    const enSpots = SITE_CONTENT.en.materials.spots;
    const arSpots = SITE_CONTENT.ar.materials.spots;
    for (let i = 0; i < enSpots.length; i++) {
      const enS = enSpots[i];
      const arS = arSpots[i];
      await dbExecute(
        `INSERT INTO material_spots
          (sort_order, pos_x, pos_y, name_en, name_ar, src_en, src_ar, use_en, use_ar)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          i + 1,
          enS.x,
          enS.y,
          enS.name,
          arS.name,
          enS.src,
          arS.src,
          enS.use,
          arS.use,
        ]
      );
    }
  }

  // Seed initial built-in media_assets so they are reusable in the Media Library
  const mediaCount = await dbQuery<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM media_assets"
  );
  if (Number(mediaCount[0]?.cnt ?? 0) === 0) {
    const initialMedia: Array<[string, string, string, string]> = [
      ["/media/logo.png", "logo.png", "branding", "image/png"],
      ["/media/logo-mark.png", "logo-mark.png", "branding", "image/png"],
      ["/media/studio/studio.webp", "studio.webp", "studio", "image/webp"],
      ["/media/studio/materials.webp", "materials.webp", "materials", "image/webp"],
      ["/media/rooms/living-before.webp", "living-before.webp", "projects", "image/webp"],
      ["/media/rooms/living-after.webp", "living-after.webp", "projects", "image/webp"],
      ["/media/rooms/kitchen-before.webp", "kitchen-before.webp", "projects", "image/webp"],
      ["/media/rooms/kitchen-after.webp", "kitchen-after.webp", "projects", "image/webp"],
      ["/media/rooms/bedroom-before.webp", "bedroom-before.webp", "projects", "image/webp"],
      ["/media/rooms/bedroom-after.webp", "bedroom-after.webp", "projects", "image/webp"],
      ["/media/rooms/bath-before.webp", "bath-before.webp", "projects", "image/webp"],
      ["/media/rooms/bath-after.webp", "bath-after.webp", "projects", "image/webp"],
      ["/media/rooms/study-before.webp", "study-before.webp", "projects", "image/webp"],
      ["/media/rooms/study-after.webp", "study-after.webp", "projects", "image/webp"],
    ];
    for (const [url, name, folder, mime] of initialMedia) {
      await dbExecute(
        `INSERT IGNORE INTO media_assets (url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text)
         VALUES (?, '', '', ?, ?, ?, 0, '')`,
        [url, name, folder, mime]
      );
    }
  }
}

export function ensureDatabaseReady(): Promise<void> {
  if (!global.__mpDbReadyPromise || global.__mpDbReadyVersion !== SCHEMA_VERSION) {
    global.__mpDbReadyVersion = SCHEMA_VERSION;
    global.__mpDbReadyPromise = initSchemaAndSeed().catch((err) => {
      global.__mpDbReadyPromise = undefined;
      global.__mpDbReadyVersion = undefined;
      throw err;
    });
  }
  return global.__mpDbReadyPromise;
}
