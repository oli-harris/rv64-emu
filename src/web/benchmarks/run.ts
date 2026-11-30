import type { BenchmarkConfig, BenchmarkResult } from "@bench/run";
import { benchmarks as files } from "virtual:riscv-binaries";
import type { Request } from "./worker";

export type BenchmarkFile = { name: string; url: string };

export const benchmarks: BenchmarkFile[] = files
  .map((file) => ({
    name: file
      .split("/")
      .pop()!
      .replace(/\.riscv$/, ""),
    url: import.meta.env.BASE_URL + file,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

type Reply = { result: BenchmarkResult } | { error: string };

export async function bench(name: string, config?: BenchmarkConfig): Promise<BenchmarkResult> {
  const file = benchmarks.find((benchmark) => benchmark.name === name);

  if (!file) throw new Error(`No benchmark named ${name}`);
  const response = await fetch(file.url);

  if (!response.ok) throw new Error(`Could not load ${name}: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();

  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  return new Promise<BenchmarkResult>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if ("error" in data) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = (event) => reject(new Error(event.message));
    worker.postMessage({ buffer, config } satisfies Request, [buffer]);
  }).finally(() => worker.terminate());
}
