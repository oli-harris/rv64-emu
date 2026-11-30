import { bench, benchmarks } from "./run";

// Used by bench/benchmark.ts, which can't import bench/run.ts itself: Node doesn't resolve the @/ aliases
declare global {
  interface Window {
    benchmarks: string[];
    bench: typeof bench;
  }
}

window.benchmarks = benchmarks.map((benchmark) => benchmark.name);
window.bench = bench;
