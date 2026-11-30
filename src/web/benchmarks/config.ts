import type { BenchmarkConfig } from "@bench/run";
import { formatBytes } from "../lib/format";

export type ConfigErrors = Partial<Record<keyof BenchmarkConfig, string>>;

// Each value must be a whole number of at least its minimum. memorySize is also capped: it is allocated up front
const minimums: Record<keyof BenchmarkConfig, number> = {
  memorySize: 4096,
  warmups: 0,
  minRepeats: 1,
  maxRepeats: 1,
  minTotalMs: 0,
  batchCycles: 1,
  maxBatches: 1,
};
const maxMemory = 1 << 28;

export const keys = Object.keys(minimums) as (keyof BenchmarkConfig)[];

export const show = (key: keyof BenchmarkConfig, value: number) =>
  key === "memorySize" ? formatBytes(value) : value.toLocaleString();

export function validate(config: BenchmarkConfig): ConfigErrors {
  const found: ConfigErrors = {};
  for (const key of keys) {
    const value = config[key];
    if (!Number.isInteger(value)) found[key] = "must be a whole number";
    else if (value < minimums[key]) found[key] = `must be at least ${show(key, minimums[key])}`;
  }
  if (found.memorySize === undefined && config.memorySize > maxMemory) {
    found.memorySize = `must be at most ${formatBytes(maxMemory)}`;
  }
  if (found.minRepeats === undefined && found.maxRepeats === undefined && config.maxRepeats < config.minRepeats) {
    found.maxRepeats = "must be at least minRepeats";
  }
  return found;
}
