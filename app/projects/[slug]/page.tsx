import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/CaseStudy";
import { projects } from "@/lib/content";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, p = projects.find((q) => q.slug === slug);
  return p ? { title: p.title, description: `${p.line} ${p.type} sample project.`, alternates: { canonical: `/projects/${slug}` }, openGraph: { images: [`/img/${slug}-hero.webp`] } } : {};
}
export default async function Page({ params }: Props) {
  const { slug } = await params, i = projects.findIndex((q) => q.slug === slug), n = projects.length;
  if (i < 0) notFound();
  return <CaseStudy key={slug} p={projects[i]} next={projects[(i + 1) % n]} prev={projects[(i + n - 1) % n]} />;
}
