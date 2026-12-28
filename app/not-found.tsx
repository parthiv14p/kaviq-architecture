import { A } from "@/components/Shell";
export default function NotFound() {
  return <section data-tone="ivory" className="gutter flex min-h-svh flex-col items-start justify-center gap-8 bg-ivory"><h1 className="max-w-[12em] text-display">Nothing has been built here.</h1><p className="text-lead">The page may have moved, or the address may be mistyped.</p><A href="/" className="btn">Go to the home page</A></section>;
}
