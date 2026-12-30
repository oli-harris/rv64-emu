import loadElf from "@/loader/loadElf";
import { createHart, hostAddresses, runUntilToHost } from "@/run";

export function testElf(buffer: ArrayBuffer) {
  const elf = loadElf(buffer);
  const host = hostAddresses(elf);
  const hart = createHart(elf);
  const result = runUntilToHost(hart, host);

  return result;
}

export function describeTestResult(result: bigint): string {
  if (result === 1n) return "Passed";
  if ((result & 1337n) === 1337n) return "Hit an unhandled exception";
  return `Failed test case ${result >> 1n}`;
}
