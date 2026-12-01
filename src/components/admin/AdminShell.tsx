"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { AdminUser } from "@/lib/auth";

interface AdminShellProps {
  user: AdminUser;
  logoMarkUrl: string;
  brandName: string;
  newEnquiryCount: number;
  projectCount: number;
  spotCount: number;
  mediaCount: number;
  visitCount: number;
  children: ReactNode;
}

export function AdminShell({
  user,
  logoMarkUrl,
  brandName,
  newEnquiryCount,
  projectCount,
  spotCount,
  mediaCount,
  visitCount,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/admin", label: "Overview", exact: true },
    { href: "/admin/analytics", label: "Visit Analytics", count: visitCount },
    { href: "/admin/settings", label: "Branding, Theme & Contact" },
    { href: "/admin/sections", label: "Content Sections (EN / AR)" },
    { href: "/admin/projects", label: "Projects", count: projectCount },
    { href: "/admin/materials", label: "Materials Board", count: spotCount },
    { href: "/admin/media", label: "Media Library", count: mediaCount },
    { href: "/admin/enquiries", label: "Enquiries", badge: newEnquiryCount },
    { href: "/admin/security", label: "Security & Account" },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand" style={{ textDecoration: "none", color: "inherit" }}>
          <img src={logoMarkUrl} alt="" />
          <div>
            <strong>{brandName}</strong>
            <small>Dynamic MySQL + R2 CMS</small>
          </div>
        </Link>

        <nav className="adm-nav" aria-label="Admin navigation">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={active ? "on" : ""}>
                <span>{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="adm-badge">{item.badge}</span>
                )}
                {typeof item.count === "number" && (
                  <span className="adm-count">{item.count}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="adm-side__foot">
          <div className="adm-side__links">
            <a href="/" target="_blank" rel="noreferrer">View EN ↗</a>
            <a href="/ar" target="_blank" rel="noreferrer">View AR ↗</a>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            style={{ color: "#f5f4f0", borderColor: "rgba(245,244,240,.22)" }}
            onClick={handleLogout}
          >
            Sign Out ({user.email})
          </button>
        </div>
      </aside>

      <main className="adm-main">{children}</main>
    </div>
  );
}
