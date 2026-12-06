import { redirect } from "next/navigation";
import { getCurrentAdmin, hasAnyAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/cms";
import { buildCustomFontCss } from "@/lib/fonts";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentAdmin();
  if (user) {
    redirect("/admin");
  }
  const [anyAdmin, settings] = await Promise.all([hasAnyAdmin(), getSiteSettings()]);
  const customFontCss = buildCustomFontCss(settings.fonts);

  return (
    <>
      {customFontCss && (
        <style id="mp-login-fonts" dangerouslySetInnerHTML={{ __html: customFontCss }} />
      )}
      <AdminLoginForm
        needsSetup={!anyAdmin}
        brandName={settings.brandName}
        logoMarkUrl={settings.logoMarkUrl}
        studioImageUrl={settings.studioImageUrl}
        theme={settings.theme}
      />
    </>
  );
}
