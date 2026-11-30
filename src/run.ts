import Hart from "@/emulator/hart";
import Memory from "@/emulator/memory";
import { type ELF } from "@/loader/loadElf";

export const unsupportedEnvs = new Set(["v"]);

export function createHart(elf: ELF, memorySize = 1 << 20): Hart {
  const memory = new Memory(memorySize, Number(elf.entry));
  for (const segment of elf.segments) {
    memory.loadBinary(segment.data, Number(segment.vaddr));
  }

  return new Hart(memory, Number(elf.entry));
}

export function toHostAddress(elf: ELF): number {
  if (!elf.symbols.has("tohost")) throw new Error("ELF file doesn't contain symbol tohost");
  return Number(elf.symbols.get("tohost"));
}

export function runUntilToHost(hart: Hart, toHost: number, batchCycles = 256, maxBatches = 1000): bigint {
  for (let i = 0; i < maxBatches; i++) {
    for (let cycle = 0; cycle < batchCycles; cycle++) {
      hart.step();
    }

    if (hart.memory.load64(toHost) !== 0n) {
      return hart.memory.load64(toHost);
    }
  }

  throw new Error(`Test failed to halt after ${(maxBatches * batchCycles).toLocaleString()} cycles`);
}
