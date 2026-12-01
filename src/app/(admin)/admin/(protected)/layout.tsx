import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentAdmin } from "@/lib/auth";
import { getAdminSidebarCounts, getSiteSettings } from "@/lib/cms";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentAdmin();
  if (!user) {
    redirect("/admin/login");
  }

  const [settings, counts] = await Promise.all([
    getSiteSettings(),
    getAdminSidebarCounts(),
  ]);

  return (
    <AdminShell
      user={user}
      logoMarkUrl={settings.logoMarkUrl}
      brandName={settings.brandName}
      newEnquiryCount={counts.newEnquiries}
      projectCount={counts.projects}
      spotCount={counts.spots}
      mediaCount={counts.media}
      visitCount={counts.visits}
    >
      {children}
    </AdminShell>
  );
}
