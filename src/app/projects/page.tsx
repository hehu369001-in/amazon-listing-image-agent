import { AppShell } from "@/components/AppShell";
import { ProjectHistory } from "@/components/ProjectHistory";
import { listProjects } from "@/lib/projectStore";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await listProjects();

  return (
    <AppShell>
      <ProjectHistory projects={projects} />
    </AppShell>
  );
}
