import { getMediaAssetsPaginated } from "@/lib/cms";
import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; q?: string; page?: string; pageSize?: string }>;
}) {
  const params = await searchParams;
  const folder = params.folder || "all";
  const q = params.q || "";
  const result = await getMediaAssetsPaginated({
    folder,
    q,
    page: Number(params.page) || 1,
    pageSize: Number(params.pageSize) || 12,
  });

  return (
    <MediaLibraryManager
      paginated={result}
      folderCounts={result.folderCounts}
      allCount={result.allCount}
      initialFolder={folder}
      initialQuery={q}
    />
  );
}
