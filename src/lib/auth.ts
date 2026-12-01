import crypto from "crypto";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "./db";
import { ensureDatabaseReady } from "./schema";

export const SESSION_COOKIE_NAME = "mp_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

function getSigningSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("NEXTAUTH_SECRET must be set and at least 16 characters.");
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(rawToken: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const dot = cookieValue.lastIndexOf(".");
  if (dot <= 0) return null;
  const rawToken = cookieValue.slice(0, dot);
  const sigHex = cookieValue.slice(dot + 1);
  if (!/^[a-f0-9]{64}$/.test(rawToken) || !/^[a-f0-9]{64}$/.test(sigHex)) return null;

  const expectedHex = crypto
    .createHmac("sha256", getSigningSecret())
    .update(rawToken)
    .digest("hex");

  const a = Buffer.from(sigHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function hasAnyAdmin(): Promise<boolean> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM admin_users");
  return Number(rows[0]?.cnt ?? 0) > 0;
}

export async function createAdminUser(input: {
  email: string;
  name: string;
  password: string;
}): Promise<AdminUser> {
  await ensureDatabaseReady();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid email address");
  }
  if (input.password.length < 10) {
    throw new Error("Password must be at least 10 characters");
  }
  const passwordHash = hashPassword(input.password);
  const res = await dbExecute(
    "INSERT INTO admin_users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')",
    [email, name || "Admin", passwordHash]
  );
  return { id: res.insertId, email, name: name || "Admin", role: "admin" };
}

export async function createSessionForUser(userId: number): Promise<void> {
  await ensureDatabaseReady();
  // Clean up expired sessions opportunistically
  await dbExecute("DELETE FROM admin_sessions WHERE expires_at < NOW()");

  const rawToken = crypto.randomBytes(32).toString("hex");
  const sessionId = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await dbExecute(
    "INSERT INTO admin_sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
    [sessionId, userId, expiresAt]
  );

  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, signToken(rawToken), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<AdminUser | null> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, email, name, role, password_hash FROM admin_users WHERE email = ? LIMIT 1",
    [email.trim().toLowerCase()]
  );
  const row = rows[0];
  if (!row) return null;
  if (!verifyPassword(password, String(row.password_hash))) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
  };
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  await ensureDatabaseReady();
  const jar = await cookies();
  const rawCookie = jar.get(SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  const rawToken = verifySignedToken(rawCookie);
  if (!rawToken) return null;

  const sessionId = hashSessionToken(rawToken);
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT u.id, u.email, u.name, u.role
     FROM admin_sessions s
     INNER JOIN admin_users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > NOW()
     LIMIT 1`,
    [sessionId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
  };
}

export async function logoutCurrentAdmin(): Promise<void> {
  await ensureDatabaseReady();
  const jar = await cookies();
  const rawCookie = jar.get(SESSION_COOKIE_NAME)?.value;
  if (rawCookie) {
    const rawToken = verifySignedToken(rawCookie);
    if (rawToken) {
      await dbExecute("DELETE FROM admin_sessions WHERE id = ?", [
        hashSessionToken(rawToken),
      ]);
    }
  }
  jar.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function updateAdminPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  await ensureDatabaseReady();
  if (newPassword.length < 10) {
    throw new Error("New password must be at least 10 characters");
  }
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT password_hash FROM admin_users WHERE id = ? LIMIT 1",
    [userId]
  );
  if (!rows[0] || !verifyPassword(currentPassword, String(rows[0].password_hash))) {
    return false;
  }
  const nextHash = hashPassword(newPassword);
  await dbExecute("UPDATE admin_users SET password_hash = ? WHERE id = ?", [
    nextHash,
    userId,
  ]);
  return true;
}
