import type { Metadata } from "next";
import { WalkExperience } from "@/components/WalkExperience";

export const metadata: Metadata = {
  title: "Walk KaviQ House in 3D",
  description:
    "Explore KaviQ House in real-time first-person 3D with procedural PBR timber, zinc and concrete materials, lake water shaders, dynamic solar lighting and volumetric hearth fire.",
  alternates: { canonical: "/walk" },
};

export default async function WalkPage({
  searchParams,
}: {
  searchParams: Promise<{ cam?: string; hour?: string; weather?: string; hud?: string }>;
}) {
  const sp = await searchParams;
  const parsedHour = sp.hour !== undefined ? Number(sp.hour) : NaN;
  const hour = Number.isFinite(parsedHour) ? Math.max(0, Math.min(3, parsedHour)) : 2.05;
  const weather = sp.weather === "mist" || sp.weather === "rain" ? sp.weather : "clear";
  const hud = sp.hud !== "0";

  return <WalkExperience initialCam={sp.cam ?? "lake"} initialHour={hour} initialWeather={weather} initialHud={hud} />;
}
