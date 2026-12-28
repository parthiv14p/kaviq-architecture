import type { SVGProps } from "react";

/**
 * Architectural monogram for KaviQ House:
 * chimney spine, 48-degree gable roof, K-stair diagonal, lakeside horizon line, and clay solar oculus.
 */
export function KaviQMark({
  className = "h-6 w-6",
  accent = "#9B3A24",
  ...rest
}: SVGProps<SVGSVGElement> & { accent?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden {...rest}>
      <path d="M10 49H54" stroke="currentColor" strokeWidth="3.6" strokeLinecap="square" />
      <path d="M18 49V17H23V24" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="miter" />
      <path d="M11 37L33 15L51 33V49" stroke="currentColor" strokeWidth="3.8" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M19 35L33 49" stroke="currentColor" strokeWidth="3.4" strokeLinecap="butt" />
      <circle cx="46" cy="17" r="4.8" fill={accent} />
    </svg>
  );
}
