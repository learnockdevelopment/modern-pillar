import {
  getAnalyticsSummary,
  getVisitsPaginated,
  type AnalyticsRange,
} from "@/lib/analytics";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    locale?: string;
    device?: string;
    q?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const r = params.range;
  const range: AnalyticsRange =
    r === "7d" || r === "30d" || r === "90d" || r === "all" ? r : "30d";
  const locale = params.locale === "en" || params.locale === "ar" ? params.locale : "all";
  const device =
    params.device === "desktop" || params.device === "mobile" || params.device === "tablet"
      ? params.device
      : "all";
  const q = params.q || "";

  const [summary, visitsPaginated] = await Promise.all([
    getAnalyticsSummary(range),
    getVisitsPaginated({
      range,
      locale,
      device,
      q,
      page: Number(params.page) || 1,
      pageSize: Number(params.pageSize) || 15,
    }),
  ]);

  return (
    <AnalyticsDashboard
      summary={summary}
      visitsPaginated={visitsPaginated}
      initialLocale={locale}
      initialDevice={device}
      initialQuery={q}
    />
  );
}
