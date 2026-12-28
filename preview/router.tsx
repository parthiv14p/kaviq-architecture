// Stand-in for lib/router.ts: the whole site in one page, with short # addresses.
import { useSyncExternalStore } from "react";
let path = read();
const subs = new Set<() => void>();
function read() { const h = location.hash.slice(1); if (h.startsWith("project-")) return "/projects/" + h.slice(8); return h === "contact" || h === "privacy" ? "/" + h : "/"; }
const set = (p: string) => { path = p; subs.forEach((f) => f()); };
export const url = (href: string) => { const [p, h] = href.split("#"); if (p.startsWith("/projects/")) return "#project-" + p.slice(10); if (p === "/contact" || p === "/privacy") return "#" + p.slice(1); return "#" + (h || "home"); };
window.addEventListener("hashchange", () => { const p = read(); if (p !== path) set(p); });
export const usePathname = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => path);
export const usePush = () => (p: string) => { try { history.pushState(null, "", url(p)); } catch { /* some frames forbid it */ } set(p); };
export const hasServer = false;
