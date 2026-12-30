import type { Extension } from "./extensions/extension";

// === Types ===
export type DecodedInstruction = { instruction: number; extension: Extension | undefined };
export type Operands = { rd: number; rs1: number; rs2: number; imm: number };

type R = Pick<Operands, "rd" | "rs1" | "rs2">;
type I = Pick<Operands, "rd" | "rs1" | "imm">;
type IU = I;
type S = Pick<Operands, "rs1" | "rs2" | "imm">;
type B = S;
type U = Pick<Operands, "rd" | "imm">;
type J = U;

type Decoded<Instruction extends number, Format> = DecodedInstruction & { instruction: Instruction } & Format;

// === Helpers ===
export function bits(raw: number, high: number, low: number): number {
  return (raw << (31 - high)) >>> (31 - high + low);
}

export function signedBits(raw: number, high: number, low: number): number {
  return (raw << (31 - high)) >> (31 - high + low);
}

export function checkBit(raw: number, position: number): boolean {
  return (raw & (1 << position)) !== 0;
}

export function instructionMisaligned(address: number): boolean {
  return !!(address & 0x3);
}

// === Field extractors ===
export function opcode(rawInstruction: number): number {
  return bits(rawInstruction, 6, 0);
}

export function rd(rawInstruction: number): number {
  return bits(rawInstruction, 11, 7);
}

export function rs1(rawInstruction: number): number {
  return bits(rawInstruction, 19, 15);
}

export function rs2(rawInstruction: number): number {
  return bits(rawInstruction, 24, 20);
}

export function func3(rawInstruction: number): number {
  return bits(rawInstruction, 14, 12);
}

export function func7(rawInstruction: number): number {
  return bits(rawInstruction, 31, 25);
}

export function imm12(rawInstruction: number): number {
  return signedBits(rawInstruction, 31, 20);
}

export function imm12U(rawInstruction: number): number {
  return bits(rawInstruction, 31, 20);
}

// === Instruction Formats ===
// Unused operands are 0, so all the objects share one shape
function build<T extends number>(
  instruction: T,
  rd: number,
  rs1: number,
  rs2: number,
  imm: number
): Decoded<T, Operands> {
  return { instruction, rd, rs1, rs2, imm, extension: undefined };
}

// RISC-V Instruction Decoders
export const decodeAs = {
  R<T extends number>(instruction: T, rawInstruction: number): Decoded<T, R> {
    return build(instruction, rd(rawInstruction), rs1(rawInstruction), rs2(rawInstruction), 0);
  },
  I<T extends number>(instruction: T, rawInstruction: number): Decoded<T, I> {
    return build(instruction, rd(rawInstruction), rs1(rawInstruction), 0, imm12(rawInstruction));
  },
  IU<T extends number>(instruction: T, rawInstruction: number): Decoded<T, IU> {
    return build(instruction, rd(rawInstruction), rs1(rawInstruction), 0, imm12U(rawInstruction));
  },
  S<T extends number>(instruction: T, rawInstruction: number): Decoded<T, S> {
    const imm4_0 = bits(rawInstruction, 11, 7);
    const imm11_5 = signedBits(rawInstruction, 31, 25);
    return build(instruction, 0, rs1(rawInstruction), rs2(rawInstruction), (imm11_5 << 5) | imm4_0);
  },
  B<T extends number>(instruction: T, rawInstruction: number): Decoded<T, B> {
    const imm11 = bits(rawInstruction, 7, 7);
    const imm4_1 = bits(rawInstruction, 11, 8);
    const imm10_5 = bits(rawInstruction, 30, 25);
    const imm12 = signedBits(rawInstruction, 31, 31);
    return build(
      instruction,
      0,
      rs1(rawInstruction),
      rs2(rawInstruction),
      (imm12 << 12) | (imm11 << 11) | (imm10_5 << 5) | (imm4_1 << 1)
    );
  },
  U<T extends number>(instruction: T, rawInstruction: number): Decoded<T, U> {
    return build(instruction, rd(rawInstruction), 0, 0, bits(rawInstruction, 31, 12) << 12);
  },
  J<T extends number>(instruction: T, rawInstruction: number): Decoded<T, J> {
    const imm20 = signedBits(rawInstruction, 31, 31);
    const imm10_1 = bits(rawInstruction, 30, 21);
    const imm11 = bits(rawInstruction, 20, 20);
    const imm19_12 = bits(rawInstruction, 19, 12);
    return build(
      instruction,
      rd(rawInstruction),
      0,
      0,
      (imm20 << 20) | (imm19_12 << 12) | (imm11 << 11) | (imm10_1 << 1)
    );
  },
};
