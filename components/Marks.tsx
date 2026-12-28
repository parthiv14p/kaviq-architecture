"use client";
import { useMemo, type CSSProperties } from "react";
import { castBoxShadow, computeSolar, VESPER_VOLUMES } from "@/lib/heliodon";

/* Notes written over the film. Every note is tied to a real point of the model, so it lands on the right spot. --p runs 0 to 1. */
const lit = (from: number, to: number): CSSProperties => ({ opacity: `clamp(0, calc((var(--p) - ${from}) / ${(to - from).toFixed(3)}), 1)` });
const pull = (from: number, to: number): CSSProperties => ({ strokeDasharray: 1, strokeDashoffset: `calc(1 - clamp(0, calc((var(--p) - ${from}) / ${(to - from).toFixed(3)}), 1))` });

export function SiteMarks({ tall, solarHour }: { tall: boolean; solarHour?: number }) {
  const [x0, z0, w, h] = tall ? [-30.5, -48.67, 57, 101.33] : [-41.6, -23.1, 80, 45], f = tall ? 1.75 : 0.98;
  const say = (x: number, y: number, t: string, a: "start" | "middle" | "end" = "middle", d = 0.6) => <text x={x} y={y} fontSize={f} fontWeight="600" textAnchor={a} fill="#F4F1EA" style={lit(d, d + 0.25)}>{t}</text>;
  const solar = useMemo(() => (solarHour !== undefined ? computeSolar(solarHour) : null), [solarHour]);
  const shadows = useMemo(() => (solar ? VESPER_VOLUMES.map((v) => castBoxShadow(v, solar.shadowPerMetre)) : []), [solar]);
  // Parametric point along the SVG sun arc for live Heliodon scrubbing
  const arcPt = useMemo(() => {
    if (!solar) return null;
    const u = (solar.hour - 6) / 14;
    if (tall) {
      const ang = u * Math.PI;
      return [-2 + 19 * Math.cos(ang), -14 + 44 * Math.sin(ang)];
    }
    const ang = u * Math.PI;
    return [-1.6 + 31.6 * Math.cos(ang), -12 + 27.4 * Math.sin(ang)];
  }, [solar, tall]);
  return (
    <svg viewBox={`${x0} ${z0} ${w} ${h}`} className="m-site invisible absolute inset-0 h-full w-full" aria-hidden>
      <rect x={x0} y={z0} width={w} height={h} fill="#222" style={{ opacity: "calc(var(--p) * .3)" }} />
      {shadows.length > 0 && <g fill="#0c0c0c" style={{ opacity: "calc(var(--p) * .42)" }}>{shadows.map((d, i) => <path key={i} d={d} />)}</g>}
      <g fill="none" stroke="#F4F1EA" strokeWidth={tall ? 0.16 : 0.1}>
        <path pathLength={1} style={pull(0, 0.7)} d={tall ? "M17 -14C20 18 10 30 -2 30S-24 18 -21 -14" : "M30 -12C31 7 16 15.4 -1.6 15.4S-34.2 7 -33.2 -12"} />
        <path pathLength={1} style={pull(0.2, 0.7)} d={tall ? "M0 9V24M-1.4 22L0 24L1.4 22M-9 7L-16 22M-16 19.600V22L-13.8 21M9 7L16 22M16 19.600V22L13.8 21" : "M8 8.6L13 13.4M13 11.9V13.4H11.5M-4 8.6V13M-4.8 12L-4 13L-3.2 12M-22 8.6L-26 12.4M-26 10.9V12.4H-24.5"} />
        <path pathLength={1} style={pull(0.3, 0.8)} d={tall ? "M0 -36V-17M-1.2 -19L0 -17L1.2 -19" : "M0 -22.500V-16.800M-.8 -18L0 -16.800L.8 -18"} />
      </g>
      <g fill="#F4F1EA" style={lit(0.55, 0.8)}>{(tall ? [[17, -14], [-21, -14], [-2, 30]] : [[30, -12], [-33.2, -12], [-1.6, 15.4]]).map(([x, y]) => <circle key={x} cx={x} cy={y} r={tall ? 1 : 0.62} />)}</g>
      {arcPt && <circle cx={arcPt[0]} cy={arcPt[1]} r={tall ? 1.5 : 1.05} fill="#FFE2B2" stroke="#222" strokeWidth={tall ? 0.25 : 0.16} style={lit(0.45, 0.7)} />}
      {tall ? <>{say(16, -17, "Sunrise", "middle")}{say(-19, -17, "Sunset", "middle")}{say(-2, 34, "Midday sun")}{say(2, -30, "Arrive", "start", 0.7)}</> : <>{say(29.4, -13.4, "Sunrise")}{say(-32.6, -13.4, "Sunset")}{say(-0.4, 14.6, "Midday sun", "start")}{say(1.4, -19.6, "Arrive through the trees", "start", 0.7)}{say(14.2, 12.6, "Views to the lake", "start", 0.7)}</>}
    </svg>
  );
}

/** Where a point of the exploded model sits in the picture. Same camera as the render. */
function place([x, y, z]: number[], tall: boolean): [number, number] {
  const A = (-30 * Math.PI) / 180, E = (24 * Math.PI) / 180, w = tall ? 66 : 104, t = [-1.5, tall ? 7 : 10.6, -1.5], D = 420, q = [x - t[0], y - t[1], z - t[2]];
  const X = q[0] * Math.cos(A) - q[2] * Math.sin(A), Y = -q[0] * Math.sin(A) * Math.sin(E) + q[1] * Math.cos(E) - q[2] * Math.cos(A) * Math.sin(E), k = D / (D - (q[0] * Math.sin(A) * Math.cos(E) + q[1] * Math.sin(E) + q[2] * Math.cos(A) * Math.cos(E)));
  return [(0.5 + (X * k) / w + (tall ? 0 : 0.13)) * 100, (0.5 - (tall ? 0.034 : 0.0533) - (Y * k) / (w * (tall ? 16 / 9 : 9 / 16))) * 100];
}
const AXO = [
  { at: [-24.9, 22.1, 5.9], title: "Roofs", text: "Zinc over the hall, stone chips over the wings" },
  { at: [-4.5, 13.4, 8.2], title: "First floor", text: "Bedrooms, bath, study and gallery" },
  { at: [-23.4, 3.0, 4.6], title: "Ground floor", text: "Hall, kitchen, library and guest rooms" },
  { at: [-28, -0.6, 5], title: "Ground", text: "Terrace, pool and planting" },
];
export function AxoMarks({ tall }: { tall: boolean }) {
  return (
    <div className="m-axo invisible absolute inset-0 text-char" aria-hidden>
      {AXO.map((a, i) => { const [x, y] = place(a.at, tall), pad = tall ? 4 : 4.2, left = `(var(--edge, 0%) + ${pad}%)`, d = i * 0.16; return (
        <div key={a.title}>
          <span className="absolute h-px origin-left bg-char" style={{ left: `calc${left}`, width: `calc(${x}% - ${left})`, top: `${y}%`, transform: `scaleX(clamp(0, calc((var(--p) - ${d}) / .4), 1))` }} />
          <span className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-char" style={{ left: `${x}%`, top: `${y}%`, ...lit(d + 0.35, d + 0.45) }} />
          <p className="absolute" style={{ left: `calc${left}`, top: `${y}%`, width: tall ? "24%" : "21%", ...lit(d + 0.1, d + 0.4) }}><span className={`block ${tall ? "w-fit -translate-y-full bg-ivory pr-1.5 text-note font-semibold leading-tight" : "pt-2 text-title"}`}>{a.title}</span>{!tall && <span className="block text-note text-graphite [@media(max-height:900px)]:hidden">{a.text}</span>}</p>
        </div>); })}
    </div>
  );
}

const LEVELS = [[0, "0.0"], [3.5, "+3.5"], [7.1, "+7.1"], [10.4, "+10.4"]] as const;
const HERE: [number, number, string][] = [[-20.3, 1.55, "Library"], [-14.3, 2.62, "Dining"], [-8.7, 2.62, "Kitchen"], [0, 2.3, "Hall"], [9.8, 1.55, "Pool room"], [7.4, 5.1, "Bedroom"], [16.8, 4.35, "Main bedroom"]];
export function SectionMarks({ tall }: { tall: boolean }) {
  const w = tall ? 60 : 66, h = tall ? (w * 16) / 9 : (w * 9) / 16, cy = tall ? 3 : 4.2, x0 = -1.8 - w / 2, f = tall ? 1.25 : 0.78, Y = (y: number) => cy - y, r = tall ? 20.5 : 26.4;
  const arrow = (x: number, y: number, a: number, s = 0.5) => `M${x + s * Math.cos(a + 2.6)} ${Y(y) + s * Math.sin(a + 2.6)}L${x} ${Y(y)}L${x + s * Math.cos(a - 2.6)} ${Y(y) + s * Math.sin(a - 2.6)}`;
  return (
    <>
      <svg viewBox={`${x0} ${-h / 2} ${w} ${h}`} className="m-levels invisible absolute inset-0 h-full w-full" aria-hidden>
        {LEVELS.map(([y, t], i) => <g key={t} style={lit(i * 0.12, i * 0.12 + 0.4)}><path d={`M${tall ? 9 : 21.5} ${Y(y)}H${r}`} stroke="#222" strokeWidth=".045" strokeDasharray=".5 .22 .1 .22" /><path d={`M${r} ${Y(y)}l-.4 -.62h.8Z`} fill="#222" /><text x={r + 0.2} y={Y(y) + f * 1.15} fontSize={f} fontWeight="600" textAnchor="end" fill="#222">{t}</text></g>)}
        {!tall && HERE.map(([x, y, t], i) => <text key={t} x={x} y={Y(y)} fontSize=".68" fontWeight="700" textAnchor="middle" fill="#222" stroke="#F4F1EA" strokeWidth=".26" paintOrder="stroke" style={lit(0.3 + i * 0.05, 0.6 + i * 0.05)}>{t}</text>)}
      </svg>
      <svg viewBox={`${x0} ${-h / 2} ${w} ${h}`} className="m-climate invisible absolute inset-0 h-full w-full" aria-hidden fill="none" stroke="#9B3A24" strokeWidth={tall ? 0.16 : 0.1} strokeLinejoin="round">
        <path pathLength={1} style={pull(0, 0.6)} d={`M-2.6 ${Y(0.5)}C-3 ${Y(3.5)} -2 ${Y(6)} -.5 ${Y(8.9)}M2.4 ${Y(0.6)}C3 ${Y(3.4)} 1.8 ${Y(6)} .4 ${Y(8.9)}M0 ${Y(9.7)}V${Y(13.2)}`} />
        <path style={lit(0.5, 0.7)} d={arrow(0, 13.2, -Math.PI / 2, 0.7)} />
        <path pathLength={1} style={pull(0.25, 0.8)} d={`M-21.5 ${Y(9)}V${Y(4.1)}M-17 ${Y(9)}V${Y(4.1)}M-12.5 ${Y(9)}V${Y(4.1)}`} stroke="#54666a" />
        <path style={lit(0.7, 0.85)} d={[-21.5, -17, -12.5].map((x) => arrow(x, 4.1, Math.PI / 2, 0.6)).join("")} stroke="#54666a" />
        <g stroke="#F4F1EA" strokeWidth={f * 0.35} paintOrder="stroke" fontSize={f} fontWeight="600"><text x="1" y={Y(12.6)} fill="#9B3A24" style={lit(0.55, 0.8)}>{tall ? "Warm air" : "Warm air climbs and leaves"}</text><text x={tall ? -20.5 : -21.5} y={Y(9.6)} fill="#3f5054" style={lit(0.75, 1)}>{tall ? "Rain" : "Rain is held, then feeds the garden"}</text></g>
      </svg>
    </>
  );
}
