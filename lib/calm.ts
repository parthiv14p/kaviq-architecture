/**
 * Some devices ask websites for less movement (on Windows: Settings, Accessibility, Visual effects, Animation effects).
 * The site obeys, and shows a button so the visitor can choose motion for this site only.
 * This script runs before the first paint and leaves the answer on <html data-calm>.
 * Adding ?motion=on or ?motion=off to an address sets the choice too.
 */
export const CALM_SCRIPT = `(function(){var d=document.documentElement,c=null,q=(location.search.match(/[?&]motion=(on|off)/)||[])[1];try{if(q)localStorage.setItem("motion",q);c=localStorage.getItem("motion")}catch(e){}c=q||c;var asks=matchMedia("(prefers-reduced-motion: reduce)").matches;if(asks)d.setAttribute("data-asks-calm","");if(c==="off"||(asks&&c!=="on"))d.setAttribute("data-calm","")})()`;

export function chooseMotion(on: boolean) {
  const q = new URLSearchParams(location.search), had = q.has("motion"); let kept = true;
  try { localStorage.setItem("motion", on ? "on" : "off"); } catch { kept = false; }
  q.delete("motion"); if (!kept) q.set("motion", on ? "on" : "off");
  if (kept && !had) return location.reload();
  const text = q.toString(); location.replace(location.pathname + (text ? `?${text}` : ""));
}
