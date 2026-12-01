import { getAllMediaAssets } from "@/lib/cms";
import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const assets = await getAllMediaAssets();
  return <MediaLibraryManager initialAssets={assets} />;
}
