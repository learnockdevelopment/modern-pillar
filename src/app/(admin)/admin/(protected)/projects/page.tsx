import { getAllProjects } from "@/lib/cms";
import { ProjectsManager } from "@/components/admin/ProjectsManager";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const projects = await getAllProjects(false);
  return <ProjectsManager initialProjects={projects} />;
}
