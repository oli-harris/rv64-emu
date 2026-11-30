import loadElf from "@/loader/loadElf";
import { createHart, runUntilToHost, toHostAddress } from "@/run";

export function testElf(buffer: ArrayBuffer) {
  const elf = loadElf(buffer);
  const tohost = toHostAddress(elf);
  const hart = createHart(elf);
  const result = runUntilToHost(hart, tohost);

  return result;
}

export function describeTestResult(result: bigint): string {
  if (result === 1n) return "Passed";
  if ((result & 1337n) === 1337n) return "Hit an unhandled exception";
  return `Failed test case ${result >> 1n}`;
}
