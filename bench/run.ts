import loadElf from "@/loader/loadElf";
import { createHart, runUntilToHost, toHostAddress } from "@/run";

export type BenchmarkConfig = {
  memorySize: number;
  warmups: number;
  minRepeats: number;
  maxRepeats: number;
  minTotalMs: number;
  batchCycles: number;
  maxBatches: number;
};

export type BenchmarkResult = {
  completed: boolean;
  message?: string;
  init_ms: number;
  repeats: number[];
  total_ms: number;
  steps: number;
};

export const defaultConfig: BenchmarkConfig = {
  memorySize: 1 << 20,
  warmups: 3,
  minRepeats: 5,
  maxRepeats: 1000,
  minTotalMs: 250,
  batchCycles: 64,
  maxBatches: 1_500_000,
};

export function benchmarkElf(buffer: ArrayBuffer, config = defaultConfig): BenchmarkResult {
  const elf = loadElf(buffer);
  const tohost = toHostAddress(elf);
  const result: BenchmarkResult = { completed: false, init_ms: 0, repeats: [], total_ms: 0, steps: 0 };

  try {
    for (let run = 0; run < config.warmups + config.maxRepeats; run++) {
      const repeats = result.repeats.length;
      if (repeats >= config.minRepeats && result.repeats.reduce((total, ms) => total + ms, 0) >= config.minTotalMs) {
        break;
      }

      const t0 = performance.now();
      const hart = createHart(elf, config.memorySize);
      const t1 = performance.now();
      const runToHost = runUntilToHost(hart, tohost, config.batchCycles, config.maxBatches);
      const t2 = performance.now();

      if (runToHost !== 1n) {
        throw new Error(`Benchmark failed: ${runToHost}`);
      }

      if (run === 0) {
        result.init_ms = t1 - t0;
      }

      if (run >= config.warmups) {
        result.repeats.push(t2 - t1);
      }

      result.steps = hart.instructionCount;
    }
    result.completed = true;
  } catch (error) {
    result.message = error instanceof Error ? error.message : String(error);
  }

  result.total_ms = result.repeats.reduce((total, ms) => total + ms, 0);
  return result;
}

export function averageMips(results: BenchmarkResult[]): number {
  const completed = results.filter((result) => result.completed);
  const instructions = completed.reduce((total, result) => total + result.steps, 0);
  const ms = completed.reduce((total, result) => total + median(result.repeats), 0);

  return instructions / ms / 1000;
}

export const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
