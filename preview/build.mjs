// Builds the site as plain files that open without a server-side runtime: npm run preview
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
const CALM = readFileSync(path.resolve(import.meta.dirname, "../lib/calm.ts"), "utf8").match(/CALM_SCRIPT = `(.*?)`;/s)[1];
const root = path.resolve(import.meta.dirname, ".."), out = path.join(root, "preview/dist");
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const d of ["img", "film", "fonts"]) cpSync(path.join(root, "public", d), path.join(out, d), { recursive: true });
await build({
  entryPoints: { app: path.join(root, "preview/main.tsx") }, outdir: path.join(out, "js"), bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", jsx: "automatic", logLevel: "warning",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_BASE_PATH": '"."' },
  plugins: [{ name: "site", setup(b) {
    b.onResolve({ filter: /^@\/lib\/router$/ }, () => ({ path: path.join(root, "preview/router.tsx") }));
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: root, kind: a.kind }));
  } }],
});
execFileSync("npx", ["tailwindcss", "-i", "app/globals.css", "-o", path.join(out, "site.css"), "--minify"], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
writeFileSync(path.join(out, "site.css"), readFileSync(path.join(out, "site.css"), "utf8").replaceAll('/fonts/', 'fonts/'));
writeFileSync(path.join(out, "index.html"), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><script>${CALM}</script><title>Architecture studio, The Cut</title>
<meta name="claude:search" content="A scroll-driven website for an architecture studio. A pencil drawing of a lakeside mansion is built as you scroll, then the camera rises and the house opens into its site plan, floor plans, exploded view, elevations, section and rooms, and everything assembles into one presentation board. Includes sample projects, services and an enquiry form.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="preload" href="fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="site.css"></head>
<body><div id="root"></div><script type="module" src="js/app.js"></script></body></html>`);
console.log("preview built in", out);
