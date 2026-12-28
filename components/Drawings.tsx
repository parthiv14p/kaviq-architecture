"use client";
import { memo, useMemo } from "react";
import { castBoxShadow, computeSolar, HOUSE_VOLUMES } from "@/lib/heliodon";
import { house, layers as build, rooms, type Room } from "@/lib/house";
import plan from "@/lib/plan.json";

/* Floor plans ------------------------------------------------------------- */
/** The part of the ground each film frame looks at, in metres: [x, z, width, height]. Keeps drawing and picture in register. */
export const FRAME = { wide: [-41.6, -23.1, 80, 45], tall: [-30.5, -48.67, 57, 101.33] } as const;
const C = "#222222", G = "#8b867d";
/** Things nearer the camera look slightly larger, in the drawing as in the picture. */
const near = (k: number, tall?: boolean) => { const [x, z] = tall ? [-2, 2] : [-1.6, -0.6]; return `translate(${x} ${z}) scale(${k}) translate(${-x} ${-z})`; };

type PlanProps = { floor: "g" | "f"; view: readonly [number, number, number, number]; tall?: boolean; labels?: "names" | "numbers" | "none"; sw?: number; land?: boolean; className?: string; fit?: string; onRoom?: (r: Room | null) => void; onPickRoom?: (r: Room) => void; room?: number | null; bg?: string; solarHour?: number; highlightRoom?: number | null };
export const Plan = memo(function Plan({ floor, view, tall, labels = "names", sw = 0.04, land = true, className, fit = "xMidYMid slice", onRoom, onPickRoom, room, bg = "#F4F1EA", solarHour, highlightRoom }: PlanProps) {
  const p = plan[floor], k = floor === "g" ? 1.0033 : 1.012;
  const shadowPaths = useMemo(() => {
    if (solarHour === undefined) return [];
    const { shadowPerMetre } = computeSolar(solarHour);
    const vols = floor === "g" ? HOUSE_VOLUMES : [HOUSE_VOLUMES[3], HOUSE_VOLUMES[5]];
    return vols.map((v) => castBoxShadow(v, shadowPerMetre));
  }, [floor, solarHour]);
  const activeRoom = highlightRoom ?? room ?? null;
  return (
    <svg viewBox={view.join(" ")} preserveAspectRatio={fit} className={className} role="img" aria-label={floor === "g" ? `Ground floor plan of ${house.name}` : `First floor plan of ${house.name}`}>
      <rect x="-200" y="-200" width="400" height="400" fill={bg} />
      {land && <Land sw={sw} />}
      <path d={p.out} fill={bg} stroke={G} strokeWidth={sw * 0.8} />
      <path d={p.water} fill="#cfd8d6" stroke={C} strokeWidth={sw} fillRule="evenodd" />
      {floor === "f" && <path d={plan.f.roof} fill="#EBE6DB" stroke={C} strokeWidth={sw} fillRule="evenodd" />}
      {floor === "g" && <path d={plan.tree} stroke="#6d7355" strokeWidth={sw * 1.3} fill="none" />}
      <path d={p.lounge} fill="none" stroke={G} strokeWidth={sw} />
      {shadowPaths.length > 0 && (
        <g pointerEvents="none" opacity="0.16" fill="#222222">
          {shadowPaths.map((d, i) => <path key={i} d={d} />)}
        </g>
      )}
      <g transform={near(k, tall)}>
        {floor === "f" && <path d={plan.f.slab} fill="#FAF9F6" />}
        {floor === "g" && <path d="M-23.4 -15.5H4.5V-9H15V.6H4.5V8.2H-4.5V3.6H-23.4ZM-20.6 -11.1V-3.2H-4.5V-11.1Z" fill="#FAF9F6" fillRule="evenodd" />}
        <path d={p.rug} fill="#EBE6DB" />
        {(onRoom || highlightRoom != null) && rooms[floor].map((r) => <rect key={r.n} x={r.r[0]} y={r.r[2]} width={r.r[1] - r.r[0]} height={r.r[3] - r.r[2]} fill={activeRoom === r.n ? (highlightRoom === r.n ? "#9B3A24" : "#D8D0C2") : "transparent"} fillOpacity={highlightRoom === r.n ? 0.32 : 1} className={onRoom ? "cursor-crosshair transition-[fill] duration-300" : "transition-[fill] duration-300"} onPointerEnter={() => onRoom?.(r)} onPointerLeave={() => onRoom?.(null)} onPointerDown={() => onRoom?.(r)} onClick={() => onPickRoom?.(r)} />)}
        <g pointerEvents="none">
          <path d={p.stair} fill="none" stroke={C} strokeWidth={sw} />
          <path d={p.furn} fill="none" stroke="#6b665e" strokeWidth={sw} />
          {floor === "f" && <path d={plan.f.rail} fill={C} />}
          {floor === "f" && <path d="M-4.18 -2.95L4.18 6.85M4.18 -2.95L-4.18 6.85" stroke={G} strokeWidth={sw} strokeDasharray=".5 .35" />}
          <path d={p.glass} fill={C} /><path d={p.walls} fill={C} fillRule="evenodd" />
          {labels !== "none" && rooms[floor].map((r) => { const [x, z] = r.label ?? [(r.r[0] + r.r[1]) / 2, (r.r[2] + r.r[3]) / 2]; return labels === "names"
            ? r.label && <Name key={r.n} r={r} x={x} z={z} />
            : <g key={r.n}><circle cx={x} cy={z} r="1.02" fill={C} /><text x={x} y={z + 0.42} fontSize="1.2" fontWeight="600" textAnchor="middle" fill="#F4F1EA">{r.n}</text></g>; })}
        </g>
      </g>
    </svg>
  );
});

/** A room name, set as large as the room allows and broken in two when it is narrow. */
function Name({ r, x, z }: { r: Room; x: number; z: number }) {
  const w = r.r[1] - r.r[0], split = r.name.includes(" ") && r.name.length * 0.45 > w, lines = split ? r.name.split(" ") : [r.name], f = Math.min(0.74, w / (Math.max(...lines.map((l) => l.length)) * 0.6));
  return <text fontSize={f} fontWeight="600" textAnchor="middle" fill={C} stroke="#FAF9F6" strokeWidth={f * 0.3} paintOrder="stroke">{lines.map((l, i) => <tspan key={l} x={x} y={z + i * f * 1.15}>{l}</tspan>)}</text>;
}

export function Land({ sw = 0.04 }: { sw?: number }) {
  return (<g fill="none">
    {plan.land.lines.map((d, i) => <path key={i} d={d} stroke="#b9b3a7" strokeWidth={sw * 0.8} />)}
    <path d={plan.land.shore} stroke="#54666a" strokeWidth={sw * 2} />
    <path d={plan.trees} stroke="#a7ab92" strokeWidth={sw * 0.9} />
  </g>);
}

export function SitePlan({ view, sw = 0.09, className, solarHour }: { view: string; sw?: number; className?: string; solarHour?: number }) {
  const shadows = useMemo(() => {
    if (solarHour === undefined) return [];
    const { shadowPerMetre } = computeSolar(solarHour);
    return HOUSE_VOLUMES.map((v) => castBoxShadow(v, shadowPerMetre));
  }, [solarHour]);
  return (
    <svg viewBox={view} className={className} role="img" aria-label="Site plan: the house between forest and lake">
      <path d={plan.land.shore + ""} fill="none" stroke="#54666a" strokeWidth={sw * 3} />
      <Land sw={sw} />
      <path d={plan.g.out} fill="#F4F1EA" stroke="#8b867d" strokeWidth={sw * 0.7} /><path d={plan.g.water} fill="#cfd8d6" stroke={C} strokeWidth={sw * 0.7} />
      {shadows.length > 0 && <g fill="#222222" opacity="0.22">{shadows.map((d, i) => <path key={i} d={d} />)}</g>}
      <path d={plan.r.roof} fill="#D8D0C2" stroke={C} strokeWidth={sw * 1.4} fillRule="evenodd" /><path d={plan.r.seam} stroke={C} strokeWidth={sw * 0.5} />
    </svg>
  );
}

export function North({ className }: { className?: string }) { return <svg viewBox="-12 -12 24 24" className={className} role="img" aria-label="North is up"><circle r="11" fill="none" stroke="currentColor" /><path d="M0 -11V11" stroke="currentColor" /><path d="M0 -11L4 4H0Z" fill="currentColor" /></svg>; }

/* Four moves: the house as plain blocks ----------------------------------- */
type P3 = [number, number, number];
const A = (30 * Math.PI) / 180, E = (28 * Math.PI) / 180;
const flat = ([x, y, z]: P3): [number, number] => [x * Math.cos(A) + z * Math.sin(A), -y * Math.cos(E) - (x * Math.sin(A) - z * Math.cos(A)) * Math.sin(E)];
const poly = (...p: P3[]) => "M" + p.map((q) => flat(q).map((n) => n.toFixed(2)).join(" ")).join("L") + "Z";
type Tone = { top: string; south: string; west: string };
const pale: Tone = { top: "#FAF9F6", south: "#E3DCCF", west: "#CFC7B8" }, dark: Tone = { top: "#55524d", south: "#3a3835", west: "#222222" }, wood: Tone = { top: "#D9B68C", south: "#C0966A", west: "#A67E54" };
function Block({ b, tone, h = 1, lift = 0 }: { b: [number, number, number, number, number, number]; tone: Tone; h?: number; lift?: number }) {
  const [x0, x1, y0, yy, z0, z1] = b, a = y0 + lift, c = a + (yy - y0) * h; if (h <= 0) return null;
  return <g stroke={C} strokeWidth=".09" strokeLinejoin="round"><path d={poly([x0, a, z0], [x0, a, z1], [x0, c, z1], [x0, c, z0])} fill={tone.west} /><path d={poly([x0, a, z1], [x1, a, z1], [x1, c, z1], [x0, c, z1])} fill={tone.south} /><path d={poly([x0, c, z0], [x1, c, z0], [x1, c, z1], [x0, c, z1])} fill={tone.top} /></g>;
}
const clamp = (n: number) => Math.min(1, Math.max(0, n)), soft = (n: number) => { const t = clamp(n); return 1 - (1 - t) ** 3; };
/** at: 0 to 4, one unit for each move */
export function Massing({ at, className }: { at: number; className?: string }) {
  const land = soft(at / 0.5), wing = soft(at - 1), hall = soft(at - 2), box = soft(at - 3), g = hall, y = 5 * g, r = 10.4 * g;
  const north = useMemo(() => [[-27, -14, 11], [-23.5, -19.5, 13], [-15, -20.5, 10], [-7, -21, 12], [2.5, -21.5, 11], [10, -18, 12], [17, -17, 10], [23.5, -13, 12]] as const, []);
  return (
    <svg viewBox="-38.5 -29 75 49" className={className} role="img" aria-label="The house built up from simple blocks">
      <g opacity={land}>
        <path d={poly([-30, -0.2, -23], [27, -0.2, -23], [27, -0.2, 14], [-30, -0.2, 14])} fill="#EBE6DB" stroke={C} strokeWidth=".09" />
        <path d={poly([-30, -1.4, 14], [27, -1.4, 14], [27, -1.4, 24], [-30, -1.4, 24])} fill="#cfd8d6" stroke={C} strokeWidth=".09" /><path d={poly([-30, -0.2, 14], [27, -0.2, 14], [27, -1.4, 14], [-30, -1.4, 14])} fill="#CFC7B8" stroke={C} strokeWidth=".09" />
        {north.map(([x, z, h], i) => { const [X, Y] = flat([x, 0, z]), q = h * soft(land * 1.6 - i * 0.07); return <path key={i} d={`M${X - 1.7} ${Y}L${X} ${Y - q}L${X + 1.7} ${Y}Z`} fill="#DDE0D0" stroke="#6d7355" strokeWidth=".09" strokeLinejoin="round" />; })}
        <path d={poly([-20.6, -0.1, -11.1], [-4.5, -0.1, -11.1], [-4.5, -0.1, -3.2], [-20.6, -0.1, -3.2])} fill="none" stroke={C} strokeWidth=".09" strokeDasharray=".5 .4" opacity={1 - wing} />
        <path d={poly([-24.9, -0.1, -15.5], [20.6, -0.1, -15.5], [20.6, -0.1, 8.2], [-24.9, -0.1, 8.2])} fill="none" stroke={C} strokeWidth=".12" strokeDasharray=".5 .4" />
      </g>
      <Block b={[4.5, 15, 0, 3.2, -9, 0.6]} tone={pale} h={wing} />
      <g opacity={clamp(box * 3)}><Block b={[4.5, 20.6, 3.2, 7, -10, 2.2]} tone={wood} lift={(1 - box) * 9} /></g>
      {g > 0.01 && <g stroke={C} strokeWidth=".09" strokeLinejoin="round"><path d={poly([-4.5, 0, -15.5], [-4.5, 0, 8.2], [-4.5, y, 8.2], [-4.5, y, -15.5])} fill={dark.west} /><path d={poly([-4.5, y, -15.5], [-4.5, y, 8.2], [0, r, 8.2], [0, r, -15.5])} fill={dark.top} /><path d={poly([-4.5, 0, 8.2], [4.5, 0, 8.2], [4.5, y, 8.2], [0, r, 8.2], [-4.5, y, 8.2])} fill="#F0C98F" /></g>}
      <Block b={[-23.4, -4.5, 0, 3.5, -15.5, -11.1]} tone={pale} h={wing} /><Block b={[-23.4, -20.6, 0, 3.5, -11.1, -3.2]} tone={pale} h={wing} /><Block b={[-23.4, -4.5, 0, 3.5, -3.2, 3.6]} tone={pale} h={wing} />
      <Block b={[-6.1, -4.5, 3.5, 12.2, -1, 2.2]} tone={pale} h={hall} />
    </svg>
  );
}

/* Eaves detail, layer by layer --------------------------------------------- */
const T = (50 * Math.PI) / 180, HATCH: Record<string, string> = { zinc: "#4a4c4e", batten: "url(#h-batten)", membrane: "#9B3A24", wool: "url(#h-wool)", clt: "url(#h-clt)", gap: "#FAF9F6", oak: "#C6A57C" };
const bend = (d: number): [number, number] => { const s = (d * (1 - Math.sin(T))) / Math.cos(T); return [d, d * Math.cos(T) - s * Math.sin(T)]; };
const run = (d: number) => { const [x, y] = bend(d), L = 3.3; return [[d, 2.7], [x, y], [d * Math.sin(T) + L * Math.cos(T), d * Math.cos(T) - L * Math.sin(T)]] as const; };
/** open: 0 closed, 1 pulled apart. on: the layer that is lit */
export function Detail({ open = 0, on = null, className, id = "" }: { open?: number; on?: number | null; className?: string; id?: string }) {
  let d = 0;
  return (
    <svg viewBox="-.5 -2.75 5.9 5.55" className={className} role="img" aria-label="Construction detail where the wall of the hall turns into its roof, in seven layers">
      <defs>
        <pattern id="h-batten" width=".34" height=".34" patternUnits="userSpaceOnUse"><rect width=".34" height=".34" fill="#FAF9F6" /><rect width=".14" height=".34" fill="#A67E54" /></pattern>
        <pattern id="h-wool" width=".2" height=".2" patternUnits="userSpaceOnUse"><rect width=".2" height=".2" fill="#EBE6DB" /><path d="M0 .1C.05 -.02 .05 .22 .1 .1S.15 -.02 .2 .1" fill="none" stroke="#8b867d" strokeWidth=".016" /></pattern>
        <pattern id="h-clt" width=".12" height=".12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".12" height=".12" fill="#E3CBA6" /><path d="M0 0V.12" stroke="#8a6a45" strokeWidth=".02" /></pattern>
      </defs>
      {build.map((l, i) => {
        const a = run(d), b = run(d + l.d); d += l.d; const q = [...a, ...[...b].reverse()], gap = open * i * 0.2, lit = on === null || on === i;
        return <g key={id + l.name} transform={`translate(${gap} ${gap * 0.42})`} opacity={lit ? 1 : 0.28} className="transition-opacity duration-300"><path d={"M" + q.map((p) => p.map((n) => n.toFixed(3)).join(" ")).join("L") + "Z"} fill={HATCH[l.fill]} stroke={C} strokeWidth=".014" strokeLinejoin="round" /></g>;
      })}
    </svg>
  );
}

/* Small signs --------------------------------------------------------------- */
export function Icon({ name, className }: { name: string; className?: string }) {
  const d: Record<string, React.ReactNode> = {
    sun: <><circle cx="12" cy="13" r="3.6" /><path d="M2 19.5h20M12 3v3M4.5 6l2 2M19.5 6l-2 2M2.5 13H5M19 13h2.5" /></>,
    air: <><path d="M7 21V9M7 9l-2.5 2.500M7 9l2.5 2.500M12 21V4M12 4L9.5 6.500M12 4l2.5 2.500M17 21V11M17 11l-2.5 2.500M17 11l2.5 2.5" /></>,
    rain: <><path d="M12 3c3.5 4.5 5.5 7.4 5.5 10.200a5.5 5.5 0 0 1-11 0C6.5 10.4 8.5 7.5 12 3Z" /><path d="M4 21.500h16" /></>,
    tree: <><path d="M12 2.500L6.5 11H9L5 17.500h14L15 11h2.500ZM12 17.500V22" /></>,
  };
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d[name]}</svg>;
}
