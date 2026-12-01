import { ModernPillarPage } from "@/components/ModernPillarPage";
import { getDynamicSiteData } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function ArabicHomePage() {
  const { content, settings } = await getDynamicSiteData("ar");
  return <ModernPillarPage content={content} settings={settings} />;
}
