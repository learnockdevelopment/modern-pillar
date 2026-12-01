import { ModernPillarPage } from "@/components/ModernPillarPage";
import { getDynamicSiteData } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { content, settings } = await getDynamicSiteData("en");
  return <ModernPillarPage content={content} settings={settings} />;
}
