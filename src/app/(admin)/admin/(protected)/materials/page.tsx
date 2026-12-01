import {
  getAllMaterialSpots,
  getMaterialSpotsPaginated,
  getSiteSettings,
} from "@/lib/cms";
import { MaterialsManager } from "@/components/admin/MaterialsManager";

export const dynamic = "force-dynamic";

export default async function AdminMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; pageSize?: string }>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const [paginated, allSpots, settings] = await Promise.all([
    getMaterialSpotsPaginated({
      q,
      page: Number(params.page) || 1,
      pageSize: Number(params.pageSize) || 10,
    }),
    getAllMaterialSpots(),
    getSiteSettings(),
  ]);

  return (
    <MaterialsManager
      paginated={paginated}
      allSpots={allSpots}
      initialQuery={q}
      materialsImageUrl={settings.materialsImageUrl}
    />
  );
}
