import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { CaseStudy } from "@/components/CaseStudy";
import { Contact } from "@/components/Contact";
import { Home } from "@/components/Home";
import { Privacy } from "@/components/Privacy";
import { Shell } from "@/components/Shell";
import { projects } from "@/lib/content";
import { usePathname } from "@/lib/router";
function Page() {
  const path = usePathname(), n = projects.length, i = projects.findIndex((p) => path === `/projects/${p.slug}`);
  useEffect(() => { document.title = i >= 0 ? projects[i].title : path === "/contact" ? "Contact" : "Architecture studio, The Cut"; }, [path, i]);
  if (i >= 0) return <CaseStudy key={path} p={projects[i]} next={projects[(i + 1) % n]} prev={projects[(i + n - 1) % n]} />;
  if (path === "/contact") return <Contact />;
  if (path === "/privacy") return <Privacy />;
  return <Home />;
}
createRoot(document.getElementById("root")!).render(<Shell><Page /></Shell>);
