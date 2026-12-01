import { getAnalyticsSummary, type AnalyticsRange } from "@/lib/analytics";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const r = params.range;
  const range: AnalyticsRange =
    r === "7d" || r === "30d" || r === "90d" || r === "all" ? r : "30d";
  const summary = await getAnalyticsSummary(range);
  return <AnalyticsDashboard summary={summary} />;
}
