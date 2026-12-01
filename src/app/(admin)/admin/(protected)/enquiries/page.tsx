import { getEnquiriesPaginated } from "@/lib/cms";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    locale?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const status =
    params.status === "new" || params.status === "contacted" || params.status === "archived"
      ? params.status
      : "all";
  const locale = params.locale === "en" || params.locale === "ar" ? params.locale : "all";

  const result = await getEnquiriesPaginated({
    q,
    status,
    locale,
    page: Number(params.page) || 1,
    pageSize: Number(params.pageSize) || 10,
  });

  return (
    <EnquiriesManager
      paginated={result}
      counts={result.counts}
      initialQuery={q}
      initialStatus={status}
      initialLocale={locale}
    />
  );
}
