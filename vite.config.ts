import { readdirSync, type Dirent } from "node:fs";
import { resolve } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const testBinaries = resolve(import.meta.dirname, "test/riscv");

// `virtual:riscv-tests` lists the test binaries as paths relative to the public dir, e.g. "rv64ui/rv64ui-p-add".
// Public files cannot be imported or globbed, so the list is read from disk here
// shortcut: read once per dev server start, restart `pnpm dev` after rebuilding the tests
const riscvTests: Plugin = {
  name: "riscv-tests",
  resolveId: (id) => (id === "virtual:riscv-tests" ? "\0virtual:riscv-tests" : undefined),
  load(id) {
    if (id !== "\0virtual:riscv-tests") return;
    // Suite folders only, and no hidden files such as .DS_Store
    const visible = (entry: Dirent) => !entry.name.startsWith(".");
    const files = readdirSync(testBinaries, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && visible(entry))
      .flatMap((suite) =>
        readdirSync(resolve(testBinaries, suite.name), { withFileTypes: true })
          .filter((entry) => entry.isFile() && visible(entry) && !entry.name.endsWith(".dump"))
          .map((entry) => `${suite.name}/${entry.name}`)
      );
    return `export default ${JSON.stringify(files)};`;
  },
};

export default defineConfig({
  base: process.env.CI === "true" ? "/rv64-emu/" : "/", // Serve at /rv-64/ for GitHub Pages
  root: "src/web", // html entry points live beside the web code, not in the project root
  // The riscv-test binaries are served as-is at the same URL in dev and in dist/, e.g. /rv64ui/rv64ui-p-add
  publicDir: testBinaries,
  plugins: [riscvTests, svelte(), tailwindcss()],
  build: {
    target: "esnext",
    outDir: "../../dist",
    emptyOutDir: true,
    // Each page must be listed, or `vite build` only emits index.html
    rollupOptions: {
      input: ["index.html", "tracer.html", "benchmark.html", "tests.html"].map((page) =>
        resolve(import.meta.dirname, "src/web", page)
      ),
    },
  },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
      "@test": resolve(import.meta.dirname, "test"),
    },
  },
  test: {
    root: ".", // tests live outside the web root
  },
});
