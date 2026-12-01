import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentAdmin } from "@/lib/auth";
import {
  getAllEnquiries,
  getAllMaterialSpots,
  getAllMediaAssets,
  getAllProjects,
  getSiteSettings,
} from "@/lib/cms";
import { getTotalVisitsCount } from "@/lib/analytics";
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

  const [settings, projects, spots, enquiries, media, visitCount] = await Promise.all([
    getSiteSettings(),
    getAllProjects(false),
    getAllMaterialSpots(),
    getAllEnquiries(),
    getAllMediaAssets(),
    getTotalVisitsCount(),
  ]);

  const newEnquiryCount = enquiries.filter((e) => e.status === "new").length;

  return (
    <AdminShell
      user={user}
      logoMarkUrl={settings.logoMarkUrl}
      brandName={settings.brandName}
      newEnquiryCount={newEnquiryCount}
      projectCount={projects.length}
      spotCount={spots.length}
      mediaCount={media.length}
      visitCount={visitCount}
    >
      {children}
    </AdminShell>
  );
}
