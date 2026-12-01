import { ALLOWED_SECTION_KEYS, getSectionsByLocale } from "@/lib/cms";
import type { Locale } from "@/content/siteContent";
import { SectionEditor } from "@/components/admin/SectionEditor";

export const dynamic = "force-dynamic";

export default async function AdminSectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string; section?: string }>;
}) {
  const params = await searchParams;
  const locale: Locale = params.locale === "ar" ? "ar" : "en";
  const sectionKey =
    params.section && ALLOWED_SECTION_KEYS.has(params.section)
      ? params.section
      : "hero";

  const sections = await getSectionsByLocale(locale);
  const initialData = (sections[sectionKey] as Record<string, unknown>) || {};

  return (
    <SectionEditor
      locale={locale}
      sectionKey={sectionKey}
      initialData={initialData}
    />
  );
}
