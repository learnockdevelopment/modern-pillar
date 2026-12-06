import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "./db";
import {
  DEFAULT_CONTACT_DETAILS,
  DEFAULT_FONTS,
  DEFAULT_LOGO_MARK_SIZE,
  DEFAULT_THEME,
  ensureDatabaseReady,
} from "./schema";
import {
  normalizeHeroAnimation,
  SITE_CONTENT,
  type Locale,
  type RoomNote,
  type SiteContent,
} from "@/content/siteContent";

export type ThemeTokens = typeof DEFAULT_THEME;
export type ContactSettings = typeof DEFAULT_CONTACT_DETAILS;
export type FontSettings = typeof DEFAULT_FONTS;

export interface SiteSettingsRecord {
  brandName: string;
  logoUrl: string;
  logoMarkUrl: string;
  logoMarkSize: number;
  studioImageUrl: string;
  materialsImageUrl: string;
  theme: ThemeTokens;
  contact: ContactSettings;
  fonts: FontSettings;
}

export interface ProjectRecord {
  id: number;
  slug: string;
  sortOrder: number;
  isPublished: boolean;
  days: number;
  focus: number;
  beforeImageUrl: string;
  afterImageUrl: string;
  titleEn: string;
  titleAr: string;
  whereEn: string;
  whereAr: string;
  beforeAltEn: string;
  beforeAltAr: string;
  afterAltEn: string;
  afterAltAr: string;
  notesEn: RoomNote[];
  notesAr: RoomNote[];
}

export interface MaterialSpotRecord {
  id: number;
  sortOrder: number;
  posX: string;
  posY: string;
  nameEn: string;
  nameAr: string;
  srcEn: string;
  srcAr: string;
  useEn: string;
  useAr: string;
}

export interface EnquiryRecord {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  service: string;
  scopes: string[];
  details: string;
  locale: string;
  status: "new" | "contacted" | "archived";
  createdAt: string;
}

export interface MediaAssetRecord {
  id: number;
  url: string;
  r2Key: string;
  sha256: string;
  originalName: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  createdAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function normalizePagination(
  pageRaw?: number | string,
  pageSizeRaw?: number | string,
  defaultSize = 10
): { page: number; pageSize: number; offset: number } {
  const pageSize = Math.max(
    1,
    Math.min(100, Math.floor(Number(pageSizeRaw) || defaultSize))
  );
  const page = Math.max(1, Math.floor(Number(pageRaw) || 1));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export interface DynamicSitePayload {
  content: SiteContent;
  settings: SiteSettingsRecord;
}

export const ALLOWED_SECTION_KEYS = new Set([
  "meta",
  "nav",
  "hero",
  "about",
  "work_header",
  "services",
  "materials_header",
  "vision",
  "why_us",
  "clients",
  "contact_copy",
  "footer",
]);

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getSiteSettings(): Promise<SiteSettingsRecord> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT brand_name, logo_url, logo_mark_url, logo_mark_size, studio_image_url, materials_image_url, theme_json, contact_json, fonts_json
     FROM site_settings WHERE id = 1 LIMIT 1`
  );
  const row = rows[0];
  if (!row) {
    return {
      brandName: "MODERN PILLAR",
      logoUrl: "/media/logo.png",
      logoMarkUrl: "/media/logo-mark.png",
      logoMarkSize: DEFAULT_LOGO_MARK_SIZE,
      studioImageUrl: "/media/studio/studio.webp",
      materialsImageUrl: "/media/studio/materials.webp",
      theme: DEFAULT_THEME,
      contact: DEFAULT_CONTACT_DETAILS,
      fonts: DEFAULT_FONTS,
    };
  }
  const parsedSize = Number(row.logo_mark_size);
  const logoMarkSize = Number.isFinite(parsedSize)
    ? Math.max(16, Math.min(192, Math.round(parsedSize)))
    : DEFAULT_LOGO_MARK_SIZE;
  return {
    brandName: String(row.brand_name || "MODERN PILLAR"),
    logoUrl: String(row.logo_url || "/media/logo.png"),
    logoMarkUrl: String(row.logo_mark_url || "/media/logo-mark.png"),
    logoMarkSize,
    studioImageUrl: String(row.studio_image_url || "/media/studio/studio.webp"),
    materialsImageUrl: String(row.materials_image_url || "/media/studio/materials.webp"),
    theme: { ...DEFAULT_THEME, ...safeParse<Partial<ThemeTokens>>(row.theme_json, {}) },
    contact: {
      ...DEFAULT_CONTACT_DETAILS,
      ...safeParse<Partial<ContactSettings>>(row.contact_json, {}),
    },
    fonts: {
      ...DEFAULT_FONTS,
      ...safeParse<Partial<FontSettings>>(row.fonts_json, {}),
    },
  };
}

export async function updateSiteSettings(input: SiteSettingsRecord): Promise<void> {
  await ensureDatabaseReady();
  const logoMarkSize = Math.max(
    16,
    Math.min(192, Math.round(Number(input.logoMarkSize) || DEFAULT_LOGO_MARK_SIZE))
  );
  await dbExecute(
    `UPDATE site_settings
     SET brand_name = ?, logo_url = ?, logo_mark_url = ?, logo_mark_size = ?, studio_image_url = ?,
         materials_image_url = ?, theme_json = ?, contact_json = ?, fonts_json = ?
     WHERE id = 1`,
    [
      input.brandName.slice(0, 120),
      input.logoUrl.slice(0, 512),
      input.logoMarkUrl.slice(0, 512),
      logoMarkSize,
      input.studioImageUrl.slice(0, 512),
      input.materialsImageUrl.slice(0, 512),
      JSON.stringify(input.theme),
      JSON.stringify(input.contact),
      JSON.stringify(input.fonts),
    ]
  );
}

export async function getSectionsByLocale(
  locale: Locale
): Promise<Record<string, unknown>> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT section_key, content_json FROM site_sections WHERE locale = ?",
    [locale]
  );
  const map: Record<string, unknown> = {};
  for (const row of rows) {
    map[String(row.section_key)] = safeParse(row.content_json, {});
  }
  return map;
}

export async function updateSection(
  locale: Locale,
  sectionKey: string,
  data: unknown
): Promise<void> {
  if (!ALLOWED_SECTION_KEYS.has(sectionKey)) {
    throw new Error("Invalid section key");
  }
  await ensureDatabaseReady();
  await dbExecute(
    `INSERT INTO site_sections (locale, section_key, content_json)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE content_json = VALUES(content_json)`,
    [locale, sectionKey, JSON.stringify(data)]
  );
}

export async function getAllProjects(onlyPublished = false): Promise<ProjectRecord[]> {
  await ensureDatabaseReady();
  const sql = onlyPublished
    ? "SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, id ASC"
    : "SELECT * FROM projects ORDER BY sort_order ASC, id ASC";
  const rows = await dbQuery<RowDataPacket[]>(sql);
  return rows.map(mapProjectRow);
}

function mapProjectRow(r: RowDataPacket): ProjectRecord {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    sortOrder: Number(r.sort_order),
    isPublished: Boolean(r.is_published),
    days: Number(r.days),
    focus: Number(r.focus),
    beforeImageUrl: String(r.before_image_url),
    afterImageUrl: String(r.after_image_url),
    titleEn: String(r.title_en),
    titleAr: String(r.title_ar),
    whereEn: String(r.where_en),
    whereAr: String(r.where_ar),
    beforeAltEn: String(r.before_alt_en),
    beforeAltAr: String(r.before_alt_ar),
    afterAltEn: String(r.after_alt_en),
    afterAltAr: String(r.after_alt_ar),
    notesEn: safeParse<RoomNote[]>(r.notes_en_json, []),
    notesAr: safeParse<RoomNote[]>(r.notes_ar_json, []),
  };
}

export async function getProjectsPaginated(opts: {
  q?: string;
  status?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<ProjectRecord>> {
  await ensureDatabaseReady();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (opts.status === "published") clauses.push("is_published = 1");
  else if (opts.status === "draft") clauses.push("is_published = 0");

  if (opts.q && opts.q.trim()) {
    const like = `%${opts.q.trim()}%`;
    clauses.push(
      "(slug LIKE ? OR title_en LIKE ? OR title_ar LIKE ? OR where_en LIKE ? OR where_ar LIKE ?)"
    );
    params.push(like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const countRows = await dbQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt FROM projects ${where}`,
    params
  );
  const total = Number(countRows[0]?.cnt ?? 0);
  const { pageSize, page: rawPage } = normalizePagination(opts.page, opts.pageSize, 10);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(rawPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT * FROM projects ${where} ORDER BY sort_order ASC, id ASC LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return { items: rows.map(mapProjectRow), total, page, pageSize, totalPages };
}

export async function upsertProject(
  input: Omit<ProjectRecord, "id"> & { id?: number }
): Promise<number> {
  await ensureDatabaseReady();
  const slug = input.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
  if (!slug) throw new Error("Project slug is required");

  if (input.id && input.id > 0) {
    await dbExecute(
      `UPDATE projects
       SET slug = ?, sort_order = ?, is_published = ?, days = ?, focus = ?,
           before_image_url = ?, after_image_url = ?,
           title_en = ?, title_ar = ?, where_en = ?, where_ar = ?,
           before_alt_en = ?, before_alt_ar = ?, after_alt_en = ?, after_alt_ar = ?,
           notes_en_json = ?, notes_ar_json = ?
       WHERE id = ?`,
      [
        slug,
        input.sortOrder,
        input.isPublished ? 1 : 0,
        input.days,
        input.focus,
        input.beforeImageUrl,
        input.afterImageUrl,
        input.titleEn,
        input.titleAr,
        input.whereEn,
        input.whereAr,
        input.beforeAltEn,
        input.beforeAltAr,
        input.afterAltEn,
        input.afterAltAr,
        JSON.stringify(input.notesEn),
        JSON.stringify(input.notesAr),
        input.id,
      ]
    );
    return input.id;
  }

  const res = await dbExecute(
    `INSERT INTO projects
      (slug, sort_order, is_published, days, focus, before_image_url, after_image_url,
       title_en, title_ar, where_en, where_ar,
       before_alt_en, before_alt_ar, after_alt_en, after_alt_ar,
       notes_en_json, notes_ar_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      input.sortOrder,
      input.isPublished ? 1 : 0,
      input.days,
      input.focus,
      input.beforeImageUrl,
      input.afterImageUrl,
      input.titleEn,
      input.titleAr,
      input.whereEn,
      input.whereAr,
      input.beforeAltEn,
      input.beforeAltAr,
      input.afterAltEn,
      input.afterAltAr,
      JSON.stringify(input.notesEn),
      JSON.stringify(input.notesAr),
    ]
  );
  return res.insertId;
}

export async function deleteProject(id: number): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute("DELETE FROM projects WHERE id = ?", [id]);
}

function mapSpotRow(r: RowDataPacket): MaterialSpotRecord {
  return {
    id: Number(r.id),
    sortOrder: Number(r.sort_order),
    posX: String(r.pos_x),
    posY: String(r.pos_y),
    nameEn: String(r.name_en),
    nameAr: String(r.name_ar),
    srcEn: String(r.src_en),
    srcAr: String(r.src_ar),
    useEn: String(r.use_en),
    useAr: String(r.use_ar),
  };
}

export async function getAllMaterialSpots(): Promise<MaterialSpotRecord[]> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT * FROM material_spots ORDER BY sort_order ASC, id ASC"
  );
  return rows.map(mapSpotRow);
}

export async function getMaterialSpotsPaginated(opts: {
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<MaterialSpotRecord>> {
  await ensureDatabaseReady();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (opts.q && opts.q.trim()) {
    const like = `%${opts.q.trim()}%`;
    clauses.push(
      "(name_en LIKE ? OR name_ar LIKE ? OR src_en LIKE ? OR src_ar LIKE ? OR use_en LIKE ? OR use_ar LIKE ?)"
    );
    params.push(like, like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const countRows = await dbQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt FROM material_spots ${where}`,
    params
  );
  const total = Number(countRows[0]?.cnt ?? 0);
  const { pageSize, page: rawPage } = normalizePagination(opts.page, opts.pageSize, 10);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(rawPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT * FROM material_spots ${where} ORDER BY sort_order ASC, id ASC LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return { items: rows.map(mapSpotRow), total, page, pageSize, totalPages };
}

export async function upsertMaterialSpot(
  input: Omit<MaterialSpotRecord, "id"> & { id?: number }
): Promise<number> {
  await ensureDatabaseReady();
  if (input.id && input.id > 0) {
    await dbExecute(
      `UPDATE material_spots
       SET sort_order = ?, pos_x = ?, pos_y = ?,
           name_en = ?, name_ar = ?, src_en = ?, src_ar = ?, use_en = ?, use_ar = ?
       WHERE id = ?`,
      [
        input.sortOrder,
        input.posX,
        input.posY,
        input.nameEn,
        input.nameAr,
        input.srcEn,
        input.srcAr,
        input.useEn,
        input.useAr,
        input.id,
      ]
    );
    return input.id;
  }
  const res = await dbExecute(
    `INSERT INTO material_spots
      (sort_order, pos_x, pos_y, name_en, name_ar, src_en, src_ar, use_en, use_ar)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.sortOrder,
      input.posX,
      input.posY,
      input.nameEn,
      input.nameAr,
      input.srcEn,
      input.srcAr,
      input.useEn,
      input.useAr,
    ]
  );
  return res.insertId;
}

export async function deleteMaterialSpot(id: number): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute("DELETE FROM material_spots WHERE id = ?", [id]);
}

export async function createEnquiry(input: {
  fullName: string;
  phone: string;
  email: string;
  service: string;
  scopes: string[];
  details: string;
  locale: Locale;
  ipHash: string;
}): Promise<number> {
  await ensureDatabaseReady();
  const res = await dbExecute(
    `INSERT INTO enquiries (full_name, phone, email, service, scopes_json, details, locale, status, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [
      input.fullName.slice(0, 200),
      input.phone.slice(0, 80),
      input.email.slice(0, 200),
      input.service.slice(0, 200),
      JSON.stringify(input.scopes.slice(0, 12)),
      input.details.slice(0, 4000),
      input.locale,
      input.ipHash,
    ]
  );
  return res.insertId;
}

function mapEnquiryRow(r: RowDataPacket): EnquiryRecord {
  return {
    id: Number(r.id),
    fullName: String(r.full_name),
    phone: String(r.phone || ""),
    email: String(r.email),
    service: String(r.service || ""),
    scopes: safeParse<string[]>(r.scopes_json, []),
    details: String(r.details || ""),
    locale: String(r.locale || "en"),
    status: (r.status as "new" | "contacted" | "archived") || "new",
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function getAllEnquiries(): Promise<EnquiryRecord[]> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, full_name, phone, email, service, scopes_json, details, locale, status, created_at FROM enquiries ORDER BY created_at DESC LIMIT 300"
  );
  return rows.map(mapEnquiryRow);
}

export async function getEnquiriesPaginated(opts: {
  q?: string;
  status?: "all" | "new" | "contacted" | "archived";
  locale?: "all" | "en" | "ar";
  page?: number;
  pageSize?: number;
}): Promise<
  PaginatedResult<EnquiryRecord> & {
    counts: { all: number; new: number; contacted: number; archived: number };
  }
> {
  await ensureDatabaseReady();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (opts.status && opts.status !== "all") {
    clauses.push("status = ?");
    params.push(opts.status);
  }
  if (opts.locale && opts.locale !== "all") {
    clauses.push("locale = ?");
    params.push(opts.locale);
  }
  if (opts.q && opts.q.trim()) {
    const like = `%${opts.q.trim()}%`;
    clauses.push(
      "(full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR service LIKE ? OR details LIKE ?)"
    );
    params.push(like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const [countRows, statusRows] = await Promise.all([
    dbQuery<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM enquiries ${where}`, params),
    dbQuery<RowDataPacket[]>("SELECT status, COUNT(*) AS cnt FROM enquiries GROUP BY status"),
  ]);

  const counts = { all: 0, new: 0, contacted: 0, archived: 0 };
  for (const r of statusRows) {
    const c = Number(r.cnt ?? 0);
    counts.all += c;
    if (r.status === "new") counts.new = c;
    else if (r.status === "contacted") counts.contacted = c;
    else if (r.status === "archived") counts.archived = c;
  }

  const total = Number(countRows[0]?.cnt ?? 0);
  const { pageSize, page: rawPage } = normalizePagination(opts.page, opts.pageSize, 10);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(rawPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, full_name, phone, email, service, scopes_json, details, locale, status, created_at
     FROM enquiries ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return { items: rows.map(mapEnquiryRow), total, page, pageSize, totalPages, counts };
}

export async function updateEnquiryStatus(
  id: number,
  status: "new" | "contacted" | "archived"
): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute("UPDATE enquiries SET status = ? WHERE id = ?", [status, id]);
}

export async function deleteEnquiry(id: number): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute("DELETE FROM enquiries WHERE id = ?", [id]);
}

function mapMediaRow(r: RowDataPacket): MediaAssetRecord {
  return {
    id: Number(r.id),
    url: String(r.url),
    r2Key: String(r.r2_key || ""),
    sha256: String(r.sha256 || ""),
    originalName: String(r.original_name || ""),
    folder: String(r.folder || "general"),
    mimeType: String(r.mime_type || "image/webp"),
    sizeBytes: Number(r.size_bytes || 0),
    altText: String(r.alt_text || ""),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function getMediaAssetsPaginated(opts: {
  folder?: string;
  kind?: "image" | "font" | "all";
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<
  PaginatedResult<MediaAssetRecord> & { folderCounts: Record<string, number>; allCount: number }
> {
  await ensureDatabaseReady();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (opts.folder && opts.folder !== "all") {
    clauses.push("folder = ?");
    params.push(opts.folder);
  }
  if (opts.kind === "image") {
    clauses.push("mime_type LIKE 'image/%'");
  } else if (opts.kind === "font") {
    clauses.push("mime_type LIKE 'font/%'");
  }
  if (opts.q && opts.q.trim()) {
    const like = `%${opts.q.trim()}%`;
    clauses.push("(original_name LIKE ? OR alt_text LIKE ? OR url LIKE ?)");
    params.push(like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const [countRows, folderRows] = await Promise.all([
    dbQuery<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM media_assets ${where}`, params),
    dbQuery<RowDataPacket[]>("SELECT folder, COUNT(*) AS cnt FROM media_assets GROUP BY folder"),
  ]);

  const folderCounts: Record<string, number> = {};
  let allCount = 0;
  for (const r of folderRows) {
    const c = Number(r.cnt ?? 0);
    folderCounts[String(r.folder)] = c;
    allCount += c;
  }

  const total = Number(countRows[0]?.cnt ?? 0);
  const { pageSize, page: rawPage } = normalizePagination(opts.page, opts.pageSize, 12);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(rawPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text, created_at
     FROM media_assets ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return { items: rows.map(mapMediaRow), total, page, pageSize, totalPages, folderCounts, allCount };
}

export async function getAdminSidebarCounts(): Promise<{
  projects: number;
  spots: number;
  media: number;
  newEnquiries: number;
  visits: number;
}> {
  await ensureDatabaseReady();
  const [p, s, m, e, v] = await Promise.all([
    dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM projects"),
    dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM material_spots"),
    dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM media_assets"),
    dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM enquiries WHERE status = 'new'"),
    dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM site_visits WHERE device_type != 'bot'"),
  ]);
  return {
    projects: Number(p[0]?.cnt ?? 0),
    spots: Number(s[0]?.cnt ?? 0),
    media: Number(m[0]?.cnt ?? 0),
    newEnquiries: Number(e[0]?.cnt ?? 0),
    visits: Number(v[0]?.cnt ?? 0),
  };
}

export async function getAllMediaAssets(filters?: {
  folder?: string;
  q?: string;
}): Promise<MediaAssetRecord[]> {
  await ensureDatabaseReady();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.folder && filters.folder !== "all") {
    clauses.push("folder = ?");
    params.push(filters.folder);
  }
  if (filters?.q && filters.q.trim()) {
    const like = `%${filters.q.trim()}%`;
    clauses.push("(original_name LIKE ? OR alt_text LIKE ? OR url LIKE ?)");
    params.push(like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text, created_at
     FROM media_assets
     ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT 400`,
    params
  );
  return rows.map(mapMediaRow);
}

export async function findMediaBySha256(sha256: string): Promise<MediaAssetRecord | null> {
  if (!sha256) return null;
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text, created_at
     FROM media_assets WHERE sha256 = ? LIMIT 1`,
    [sha256]
  );
  return rows[0] ? mapMediaRow(rows[0]) : null;
}

export async function createMediaAsset(input: {
  url: string;
  r2Key: string;
  sha256: string;
  originalName: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
  altText?: string;
}): Promise<MediaAssetRecord> {
  await ensureDatabaseReady();
  const res = await dbExecute(
    `INSERT INTO media_assets (url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.url.slice(0, 512),
      input.r2Key.slice(0, 512),
      input.sha256.slice(0, 64),
      input.originalName.slice(0, 255),
      input.folder.slice(0, 48),
      input.mimeType.slice(0, 80),
      input.sizeBytes,
      (input.altText || "").slice(0, 300),
    ]
  );
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text, created_at
     FROM media_assets WHERE id = ? LIMIT 1`,
    [res.insertId]
  );
  return mapMediaRow(rows[0]);
}

export async function updateMediaAssetMeta(
  id: number,
  patch: { originalName?: string; altText?: string; folder?: string }
): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute(
    `UPDATE media_assets
     SET original_name = COALESCE(?, original_name),
         alt_text = COALESCE(?, alt_text),
         folder = COALESCE(?, folder)
     WHERE id = ?`,
    [
      patch.originalName !== undefined ? patch.originalName.slice(0, 255) : null,
      patch.altText !== undefined ? patch.altText.slice(0, 300) : null,
      patch.folder !== undefined ? patch.folder.slice(0, 48) : null,
      id,
    ]
  );
}

export async function deleteMediaAssetRecord(id: number): Promise<MediaAssetRecord | null> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, url, r2_key, sha256, original_name, folder, mime_type, size_bytes, alt_text, created_at
     FROM media_assets WHERE id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) return null;
  const asset = mapMediaRow(rows[0]);
  await dbExecute("DELETE FROM media_assets WHERE id = ?", [id]);
  return asset;
}

export async function getDynamicSiteData(locale: Locale): Promise<DynamicSitePayload> {
  const [settings, sections, projects, spots] = await Promise.all([
    getSiteSettings(),
    getSectionsByLocale(locale),
    getAllProjects(true),
    getAllMaterialSpots(),
  ]);

  const base = SITE_CONTENT[locale];
  const isAr = locale === "ar";

  const meta = { ...base.meta, ...(sections.meta as Partial<SiteContent["meta"]> | undefined) };
  const navSec = (sections.nav as (Partial<SiteContent["nav"]> & { loaderText?: string }) | undefined) || {};
  const rawHero = (sections.hero as Partial<SiteContent["hero"]> | undefined) || {};
  const hero: SiteContent["hero"] = {
    ...base.hero,
    ...rawHero,
    animation: normalizeHeroAnimation(rawHero.animation),
  };
  const about = { ...base.about, ...(sections.about as Partial<SiteContent["about"]> | undefined) };
  const workHead = (sections.work_header as Partial<SiteContent["work"]> | undefined) || {};
  const services = { ...base.services, ...(sections.services as Partial<SiteContent["services"]> | undefined) };
  const matHead = (sections.materials_header as Partial<SiteContent["materials"]> | undefined) || {};
  const vision = { ...base.vision, ...(sections.vision as Partial<SiteContent["vision"]> | undefined) };
  const whyUs = { ...base.whyUs, ...(sections.why_us as Partial<SiteContent["whyUs"]> | undefined) };
  const clients = { ...base.clients, ...(sections.clients as Partial<SiteContent["clients"]> | undefined) };
  const contactCopy = (sections.contact_copy as Partial<SiteContent["contact"]> | undefined) || {};
  const footer = { ...base.footer, ...(sections.footer as Partial<SiteContent["footer"]> | undefined) };

  const socialParts = [
    settings.contact.facebook ? `Facebook` : "",
    settings.contact.instagram ? `Instagram` : "",
    settings.contact.linkedin ? `LinkedIn` : "",
  ].filter(Boolean);

  const contactDetails = isAr
    ? [
        { label: "الهاتف", value: settings.contact.phone },
        { label: "البريد", value: settings.contact.email },
        { label: "العنوان", value: settings.contact.addressAr },
        { label: "واتساب", value: settings.contact.whatsapp },
        {
          label: "التواصل",
          value: socialParts.length ? socialParts.join(" · ") : "Facebook · Instagram · LinkedIn",
        },
      ]
    : [
        { label: "Phone", value: settings.contact.phone },
        { label: "Email", value: settings.contact.email },
        { label: "Address", value: settings.contact.addressEn },
        { label: "WhatsApp", value: settings.contact.whatsapp },
        {
          label: "Social",
          value: socialParts.length ? socialParts.join(" · ") : "Facebook · Instagram · LinkedIn",
        },
      ];

  const mappedProjects = projects.map((p, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const daysPadded = String(p.days).padStart(3, "0");
    return {
      id: p.slug,
      num,
      days: p.days,
      daysLabel: `/ ${daysPadded}`,
      focus: p.focus,
      ariaLabel: isAr ? `مشروع ${num}، ${p.titleAr}` : `Project ${num}, ${p.titleEn}`,
      rangeAriaLabel: isAr
        ? `قارن بين قبل وبعد لمشروع ${p.titleAr}`
        : `Compare ${p.titleEn} before and after`,
      afterSrc: p.afterImageUrl,
      beforeSrc: p.beforeImageUrl,
      afterAlt: isAr ? p.afterAltAr : p.afterAltEn,
      beforeAlt: isAr ? p.beforeAltAr : p.beforeAltEn,
      title: isAr ? p.titleAr : p.titleEn,
      where: isAr ? p.whereAr : p.whereEn,
      notes: isAr ? p.notesAr : p.notesEn,
    };
  });

  const mappedSpots = spots.map((s) => ({
    x: s.posX,
    y: s.posY,
    name: isAr ? s.nameAr : s.nameEn,
    src: isAr ? s.srcAr : s.srcEn,
    use: isAr ? s.useAr : s.useEn,
  }));

  const content: SiteContent = {
    locale,
    dir: isAr ? "rtl" : "ltr",
    meta,
    loader: { text: navSec.loaderText || base.loader.text },
    nav: {
      ...base.nav,
      ...navSec,
      links: Array.isArray(navSec.links) ? navSec.links : base.nav.links,
    },
    hero,
    about,
    work: {
      eyebrow: workHead.eyebrow || base.work.eyebrow,
      headingLine1: workHead.headingLine1 || base.work.headingLine1,
      headingEm: workHead.headingEm || base.work.headingEm,
      note: workHead.note || base.work.note,
      beforeTag: workHead.beforeTag || base.work.beforeTag,
      afterTag: workHead.afterTag || base.work.afterTag,
      siteDayLabel: workHead.siteDayLabel || base.work.siteDayLabel,
      dragHint: workHead.dragHint || base.work.dragHint,
      projects: mappedProjects,
    },
    services,
    materials: {
      eyebrow: matHead.eyebrow || base.materials.eyebrow,
      headingLine1: matHead.headingLine1 || base.materials.headingLine1,
      headingEm: matHead.headingEm || base.materials.headingEm,
      lede: matHead.lede || base.materials.lede,
      imgAlt: matHead.imgAlt || base.materials.imgAlt,
      spots: mappedSpots,
    },
    vision,
    whyUs,
    clients,
    contact: {
      eyebrow: contactCopy.eyebrow || base.contact.eyebrow,
      headingLine1: contactCopy.headingLine1 || base.contact.headingLine1,
      headingEm: contactCopy.headingEm || base.contact.headingEm,
      intro: contactCopy.intro || base.contact.intro,
      details: contactDetails,
      form: {
        ...base.contact.form,
        ...(contactCopy.form || {}),
      },
    },
    footer,
  };

  return { content, settings };
}
