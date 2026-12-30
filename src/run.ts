import Hart from "@/emulator/hart";
import Memory from "@/emulator/memory";
import { type ELF } from "@/loader/loadElf";
import { SYS_WRITE } from "./emulator/constants";

export const unsupportedEnvs = new Set(["v"]);

export function createHart(elf: ELF, memorySize = 1 << 20): Hart {
  const memory = new Memory(memorySize, Number(elf.entry));
  for (const segment of elf.segments) {
    memory.loadBinary(segment.data, Number(segment.vaddr));
  }

  return new Hart(memory, Number(elf.entry));
}

export type HostAddresses = { toHost: number; fromHost: number };

export function hostAddresses(elf: ELF): HostAddresses {
  const toHost = elf.symbols.get("tohost");
  const fromHost = elf.symbols.get("fromhost");
  if (toHost === undefined || fromHost === undefined) {
    throw new Error("ELF file doesn't contain symbols tohost and fromhost");
  }

  return { toHost: Number(toHost), fromHost: Number(fromHost) };
}

// Returns the program's exit value, or 0 while it is still running
export function pollHost(hart: Hart, { toHost, fromHost }: HostAddresses): bigint {
  const value = hart.memory.loadU64(toHost);
  if (value === 0n || (value & 1n) === 1n) return value;

  // Even values are system calls
  const call = hart.memory.loadU64(Number(value));
  if (call !== SYS_WRITE) throw new Error(`Unsupported tohost system call: ${call}`);

  // shortcut: ignore printed text
  hart.memory.store64(toHost, 0n);
  hart.memory.store64(fromHost, 1n);
  return 0n;
}

export function runUntilToHost(hart: Hart, host: HostAddresses, batchCycles = 256, maxBatches = 1000): bigint {
  for (let i = 0; i < maxBatches; i++) {
    for (let cycle = 0; cycle < batchCycles; cycle++) {
      hart.step();
    }

    const exitValue = pollHost(hart, host);
    if (exitValue !== 0n) return exitValue;
  }

  throw new Error(`Test failed to halt after ${(maxBatches * batchCycles).toLocaleString()} cycles`);
}
