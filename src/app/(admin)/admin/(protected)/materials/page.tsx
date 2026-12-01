import { getAllMaterialSpots, getSiteSettings } from "@/lib/cms";
import { MaterialsManager } from "@/components/admin/MaterialsManager";

export const dynamic = "force-dynamic";

export default async function AdminMaterialsPage() {
  const [spots, settings] = await Promise.all([
    getAllMaterialSpots(),
    getSiteSettings(),
  ]);
  return (
    <MaterialsManager
      initialSpots={spots}
      materialsImageUrl={settings.materialsImageUrl}
    />
  );
}
