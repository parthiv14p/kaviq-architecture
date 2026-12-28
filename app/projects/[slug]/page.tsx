import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/CaseStudy";
import { getProjectBySlug, getProjects } from "@/lib/cms";
import { OG_IMAGE_PATH } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = true;
export const revalidate = 60;

export async function generateStaticParams() {
  const { items } = await getProjects();
  return items.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return {};
  const hero = p.images?.hero;
  const imgUrl = hero && (hero.startsWith("http") || hero.startsWith("/")) ? hero : `/img/${slug}-hero.webp`;
  return {
    title: p.title,
    description: `${p.line} ${p.type} architectural study.`,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: {
      images: [{ url: imgUrl }, { url: OG_IMAGE_PATH, width: 1200, height: 630, type: "image/jpeg" }],
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { items } = await getProjects();
  const i = items.findIndex((q) => q.slug === slug);
  if (i < 0) notFound();
  const n = items.length;
  return <CaseStudy key={slug} p={items[i]} next={items[(i + 1) % n]} prev={items[(i + n - 1) % n]} />;
}
