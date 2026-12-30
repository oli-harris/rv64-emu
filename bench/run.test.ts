import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { averageMips, median, defaultConfig, benchmarkElf } from "./run";

const read = (path: string) => {
  const file = readFileSync(path);
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
};

it.each(["towers", "dhrystone"])("repeats %s until it has enough runs and enough timed milliseconds", (name) => {
  const result = benchmarkElf(read(`bench/riscv/rv64im/${name}.riscv`), defaultConfig);

  expect(result.completed, result.message).toBe(true);
  expect(result.repeats.length).toBeGreaterThanOrEqual(defaultConfig.minRepeats);
  expect(result.total_ms).toBeGreaterThanOrEqual(defaultConfig.minTotalMs);
  expect(result.steps).toBeGreaterThan(0);
});

it("takes the median of odd and even counts", () => {
  expect(median([3, 1, 2])).toBe(2);
  expect(median([4, 1, 3, 2])).toBe(2.5);
});

it("averages MIPS by total instructions over total time, skipping failures", () => {
  const result = (steps: number, ms: number, completed = true) => ({
    completed,
    init_ms: 0,
    repeats: [ms],
    total_ms: ms,
    steps,
  });
  expect(averageMips([result(1000, 1), result(9000, 1), result(5, 99, false)])).toBe(5);
});
