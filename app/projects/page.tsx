import type { Metadata } from "next";
import { ProjectsArchive } from "@/components/ProjectsArchive";
import { getProjects } from "@/lib/cms";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Projects",
  description: "Concept projects by an imagined architecture studio, across residential, institutional, interior, and hospitality typologies.",
  alternates: { canonical: "/projects" },
};

export default async function Page() {
  const { items } = await getProjects();
  return <ProjectsArchive items={items} />;
}
