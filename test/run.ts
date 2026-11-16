import Hart from "@/emulator/hart";
import Memory from "@/emulator/memory";
import { type ELF } from "@/loader/loadElf";

const memoryBase = 0x80000000;
const memorySize = 1 << 20; // 1 MiB
const batchCycles = 256;
const maxBatches = 1000;

export const unsupportedEnvs = new Set(["v"]);

export function runRiscVTest(elf: ELF, verbose = false): bigint {
  const memory = new Memory(memorySize, memoryBase);
  for (const segment of elf.segments) {
    memory.loadBinary(segment.data, Number(segment.vaddr));
  }
  const hart = new Hart(memory, Number(elf.entry));

  const toHost = elf.symbols.get("tohost");
  if (toHost === undefined) {
    throw new Error("ELF file not a valid RISC-V test, missing 'tohost' symbol.");
  }

  const step = verbose ? () => hart.stepDebug() : () => hart.step(); // javascript abomination

  for (let i = 0; i < maxBatches; i++) {
    for (let cycle = 0; cycle < batchCycles; cycle++) {
      step();
    }

    if (memory.load64(Number(toHost)) !== 0n) {
      return memory.load64(Number(toHost));
    }
  }
  throw new Error(`Test failed to halt after ${(maxBatches * batchCycles).toLocaleString()} cycles`);
}

export function describeResult(result: bigint): string {
  if (result === 1n) return "Passed";
  if ((result & 1337n) === 1337n) return "Hit an unhandled exception";
  return `Failed test case ${result >> 1n}`;
}
