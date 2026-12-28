/** The hour shown in the closing view: 0 morning, 1 midday, 2 dusk, 3 night, plus interactive weather. */
export const HOURS = ["Morning", "Midday", "Dusk", "Night"] as const;
export const WEATHERS = [
  { id: "clear", label: "Clear" },
  { id: "mist", label: "Lake Mist" },
  { id: "rain", label: "Rain" },
] as const;
export type Weather = (typeof WEATHERS)[number]["id"];
export const daylight: { hour: number; held: boolean; weather: Weather } = { hour: 2, held: false, weather: "clear" };
