import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "src/web", // html entry points live beside the web code, not in the project root
  plugins: [svelte(), tailwindcss()],
  build: {
    target: "esnext",
    outDir: "../../dist",
    emptyOutDir: true,
  },
  test: {
    root: ".", // tests live outside the web root
  },
});
