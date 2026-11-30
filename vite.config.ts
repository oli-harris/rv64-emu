import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";

const mounts = {
  test: resolve(import.meta.dirname, "test/riscv"),
  bench: resolve(import.meta.dirname, "bench/riscv"),
};

const listBinaries = (mount: keyof typeof mounts) =>
  readdirSync(mounts[mount], { recursive: true, encoding: "utf8" })
    .filter((path) => !path.split(sep).some((part) => part.startsWith(".")) && !path.endsWith(".dump"))
    .filter((path) => statSync(resolve(mounts[mount], path)).isFile())
    .map((path) => `${mount}/${path.split(sep).join("/")}`);

// virtual:riscv-binaries, URL paths to binaries
const riscvBinaries: Plugin = {
  name: "riscv-binaries",
  resolveId: (id) => (id === "virtual:riscv-binaries" ? "\0virtual:riscv-binaries" : undefined),
  load(id) {
    if (id !== "\0virtual:riscv-binaries") return;
    return `export const tests = ${JSON.stringify(listBinaries("test"))};
            export const benchmarks = ${JSON.stringify(listBinaries("bench"))};`;
  },
  configureServer(server) {
    for (const [mount, dir] of Object.entries(mounts)) {
      server.middlewares.use(`/${mount}`, (req, res, next) => {
        const file = resolve(dir, "." + decodeURIComponent(req.url!.split("?")[0]));
        if (!file.startsWith(dir + sep) || statSync(file, { throwIfNoEntry: false })?.isFile() !== true) return next();
        res.setHeader("Content-Type", "application/octet-stream");
        res.end(readFileSync(file));
      });
    }
  },
  generateBundle() {
    for (const mount of Object.keys(mounts) as (keyof typeof mounts)[]) {
      for (const fileName of listBinaries(mount)) {
        this.emitFile({
          type: "asset",
          fileName,
          source: readFileSync(resolve(mounts[mount], fileName.slice(mount.length + 1))),
        });
      }
    }
  },
};

// Set headers in middleware for precise performance
const isolate: Connect.NextHandleFunction = (_req, res, next) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  next();
};
const isolation: Plugin = {
  name: "isolation",
  configureServer: (server) => void server.middlewares.use(isolate),
  configurePreviewServer: (server) => void server.middlewares.use(isolate),
};

export default defineConfig({
  base: process.env.CI === "true" ? "/rv64-emu/" : "/", // Serve at /rv-64/ for GitHub Pages
  root: "src/web",
  plugins: [isolation, riscvBinaries, svelte(), tailwindcss()],
  build: {
    target: "esnext",
    outDir: "../../dist",
    emptyOutDir: true,
    rollupOptions: {
      input: ["index.html", "tracer.html", "benchmark.html", "benchmarks.html", "tests.html"].map((page) =>
        resolve(import.meta.dirname, "src/web", page)
      ),
    },
  },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
      "@test": resolve(import.meta.dirname, "test"),
      "@bench": resolve(import.meta.dirname, "bench"),
    },
  },
  test: {
    root: ".",
  },
});
