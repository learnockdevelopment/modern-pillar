import { getProjectsPaginated } from "@/lib/cms";
import { ProjectsManager } from "@/components/admin/ProjectsManager";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; pageSize?: string }>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const status =
    params.status === "published" || params.status === "draft" ? params.status : "all";
  const result = await getProjectsPaginated({
    q,
    status,
    page: Number(params.page) || 1,
    pageSize: Number(params.pageSize) || 10,
  });

  return (
    <ProjectsManager
      paginated={result}
      initialQuery={q}
      initialStatus={status}
    />
  );
}
