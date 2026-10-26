import type { Extension } from "./extensions/extension";

export type DecodedInstruction = {
  instruction: number;
  rd: number | null;
  rs1: number | null;
  rs2: number | null;
  imm: number | null;
  extension?: Extension;
};
// OP Codes for RISC-V instructions
export const OPCode = {
  LUI: 0b01_101_11,
  AUIPC: 0b00_101_11,
  JAL: 0b11_011_11,
  JALR: 0b11_001_11,
  BRANCH: 0b11_000_11,
  LOAD: 0b00_000_11,
  STORE: 0b01_000_11,
  OP_IMM: 0b00_100_11,
  OP: 0b01_100_11,
  OP_IMM_32: 0b00_110_11,
  OP_32: 0b01_110_11,
  MISC_MEM: 0b00_011_11,
  SYSTEM: 0b11_100_11,
};

// Helper functions
export function bits(raw: number, high: number, low: number): number {
  return (raw << (31 - high)) >>> (31 - high + low);
}

export function signedBits(raw: number, high: number, low: number): number {
  return (raw << (31 - high)) >> (31 - high + low);
}

export function checkBit(raw: number, position: number): boolean {
  return (raw & (1 << position)) !== 0;
}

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

export function instructionMisaligned(address: number): boolean {
  return !!(address & 0x3);
}

// RISC-V Instruction Encodings
export const Encoding = {
  R(instruction: number, rawInstruction: number): DecodedInstruction {
    return {
      instruction,
      rd: rd(rawInstruction),
      rs1: rs1(rawInstruction),
      rs2: rs2(rawInstruction),
      imm: null,
    };
  },
  I(instruction: number, rawInstruction: number): DecodedInstruction {
    return {
      instruction,
      rd: rd(rawInstruction),
      rs1: rs1(rawInstruction),
      rs2: null,
      imm: imm12(rawInstruction),
    };
  },
  IU(instruction: number, rawInstruction: number): DecodedInstruction {
    const imm12U = bits(rawInstruction, 31, 20);
    return {
      instruction,
      rd: rd(rawInstruction),
      rs1: rs1(rawInstruction),
      rs2: null,
      imm: imm12U,
    };
  },
  S(instruction: number, rawInstruction: number): DecodedInstruction {
    const imm4_0 = bits(rawInstruction, 11, 7);
    const imm11_5 = signedBits(rawInstruction, 31, 25);
    return {
      instruction,
      rd: null,
      rs1: rs1(rawInstruction),
      rs2: rs2(rawInstruction),
      imm: (imm11_5 << 5) | imm4_0,
    };
  },
  B(instruction: number, rawInstruction: number): DecodedInstruction {
    const imm11 = bits(rawInstruction, 7, 7);
    const imm4_1 = bits(rawInstruction, 11, 8);
    const imm10_5 = bits(rawInstruction, 30, 25);
    const imm12 = signedBits(rawInstruction, 31, 31);
    return {
      instruction,
      rd: null,
      rs1: rs1(rawInstruction),
      rs2: rs2(rawInstruction),
      imm: (imm12 << 12) | (imm11 << 11) | (imm10_5 << 5) | (imm4_1 << 1),
    };
  },
  U(instruction: number, rawInstruction: number): DecodedInstruction {
    return {
      instruction,
      rd: rd(rawInstruction),
      rs1: null,
      rs2: null,
      imm: bits(rawInstruction, 31, 12) << 12,
    };
  },
  J(instruction: number, rawInstruction: number): DecodedInstruction {
    const imm20 = signedBits(rawInstruction, 31, 31);
    const imm10_1 = bits(rawInstruction, 30, 21);
    const imm11 = bits(rawInstruction, 20, 20);
    const imm19_12 = bits(rawInstruction, 19, 12);
    return {
      instruction,
      rd: rd(rawInstruction),
      rs1: null,
      rs2: null,
      imm: (imm20 << 20) | (imm19_12 << 12) | (imm11 << 11) | (imm10_1 << 1),
    };
  },
};
