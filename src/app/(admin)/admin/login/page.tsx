import { redirect } from "next/navigation";
import { getCurrentAdmin, hasAnyAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/cms";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentAdmin();
  if (user) {
    redirect("/admin");
  }
  const [anyAdmin, settings] = await Promise.all([hasAnyAdmin(), getSiteSettings()]);
  return <AdminLoginForm needsSetup={!anyAdmin} logoMarkUrl={settings.logoMarkUrl} />;
}
