import type { Disassembled } from "./disassemble";

export type Value = { name: string; value: string; symbol?: string; changed: boolean };
export type Row = { address: number; label?: string; instruction: Disassembled; target?: string };
export type MemoryLine = { address: string; bytes: { text: string; changed: boolean }[]; text: string };
