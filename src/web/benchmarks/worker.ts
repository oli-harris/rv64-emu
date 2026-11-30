import { benchmarkElf, type BenchmarkConfig } from "@bench/run";

export type Request = { buffer: ArrayBuffer; config?: BenchmarkConfig };

self.onmessage = ({ data: { buffer, config } }: MessageEvent<Request>) => {
  try {
    postMessage({ result: benchmarkElf(buffer, config) });
  } catch (error) {
    postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};
