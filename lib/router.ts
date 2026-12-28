"use client";
import { usePathname, useRouter } from "next/navigation";
export { usePathname };
export function usePush() { const r = useRouter(); return (path: string) => r.push(path, { scroll: false }); }
/** The address written into links. The stand-alone preview swaps this file for its own. */
export const url = (href: string) => href;
/** Whether this copy of the site has a server behind its enquiry form. */
export const hasServer = true;
