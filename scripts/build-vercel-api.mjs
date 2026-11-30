import { build } from "esbuild";

await build({
  entryPoints: ["src/vercel-entry.ts"],
  outfile: "server-build/api-bundle.mjs",
  bundle: true,
  platform: "node",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  define: { "process.env.NODE_ENV": '"production"' },
  format: "esm",
  target: "node24",
  jsx: "automatic",
});
console.log("Bundled Vercel API for Node.js.");

// Exercise the deployed ESM entry with Node, not Vite's module resolver.
const { default: api } = await import("../api/index.mjs");
const health = await api.fetch(new Request("https://build.invalid/api/health"));
if (health.status !== 200 || !(await health.json()).ok) {
  throw new Error("Bundled API health check failed");
}
