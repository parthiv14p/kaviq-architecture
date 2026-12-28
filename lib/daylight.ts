/** The hour shown in the closing view: 0 morning, 1 midday, 2 dusk, 3 night. The dial moves it, the film reads it. */
export const HOURS = ["Morning", "Midday", "Dusk", "Night"] as const;
export const daylight = { hour: 2, /** the visitor has taken the dial */ held: false };
