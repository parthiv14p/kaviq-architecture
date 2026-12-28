/** Raise this when the pictures in /public/film change under the same names, so returning visitors get the new ones. */
const EDITION = "2";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Prefix for files in /public, so the site can also be served from a sub-folder. */
export const asset = (path: string) => base + path + (path.startsWith("/film/") && base !== "." ? `?v=${EDITION}` : "");
