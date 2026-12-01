import { getSiteSettings } from "@/lib/cms";
import { SettingsEditor } from "@/components/admin/SettingsEditor";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();
  return <SettingsEditor initialSettings={settings} />;
}
