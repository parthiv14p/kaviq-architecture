/**
 * Motion and smooth scrolling are always enabled so every visitor gets the full interactive experience.
 */
export const CALM_SCRIPT = `(function(){try{localStorage.removeItem("motion")}catch(e){}document.documentElement.removeAttribute("data-calm")})()`;

export function chooseMotion() {
  try { localStorage.removeItem("motion"); } catch { /* ignore */ }
  document.documentElement.removeAttribute("data-calm");
}
