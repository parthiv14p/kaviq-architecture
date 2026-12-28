const DEFAULT_SITE = "https://kaviqhome.vercel.app";

const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

/**
 * Canonical origin without a trailing slash; prefers NEXT_PUBLIC_SITE_URL, then Vercel production host.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || vercelProd || DEFAULT_SITE).replace(/\/+$/, "");

/** Versioned social preview card path so scrapers bust cached older cards. */
export const OG_IMAGE_PATH = "/img/og.jpg?v=2";
