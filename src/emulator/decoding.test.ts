import { describe, expect, it } from "vitest";
import { bits, decodeAs, signedBits } from "./decoding";
import { RV64i } from "./extensions/rv64i/instructions";

type NamedTestInstruction = {
  name: string;
  rawInstruction: number;
  instruction: number;
  rd: number | undefined;
  rs1: number | undefined;
  rs2: number | undefined;
  imm: number | undefined;
};

const testCases: Record<keyof typeof decodeAs, NamedTestInstruction[]> = {
  R: [
    {
      name: "add 3, 1, 2",
      rawInstruction: 0b0000000_00010_00001_000_00011_0110011,
      instruction: RV64i.ADD,
      rd: 3,
      rs1: 1,
      rs2: 2,
      imm: undefined,
    },
  ],
  I: [
    {
      name: "addi 2, 1, 10",
      rawInstruction: 0b000000001010_00001_000_00010_0010011,
      instruction: RV64i.ADDI,
      rd: 2,
      rs1: 1,
      rs2: undefined,
      imm: 10,
    },
    {
      name: "addi 2, 1, -10 (sign extends negatives)",
      rawInstruction: 0b111111110110_00001_000_00010_0010011,
      instruction: RV64i.ADDI,
      rd: 2,
      rs1: 1,
      rs2: undefined,
      imm: -10,
    },
  ],
  IU: [
    {
      name: "csrrwi 1, 0xFF, 5 (no sign extension)",
      rawInstruction: 0b0000011111111_00101_101_00001_1110011,
      instruction: 0,
      rd: 1,
      rs1: 5,
      rs2: undefined,
      imm: 255, // not -127
    },
  ],
  S: [
    {
      name: "sb 2, 12(1)",
      rawInstruction: 0b0000000_00010_00001_000_01100_0100011,
      instruction: RV64i.SB,
      rd: undefined,
      rs1: 1,
      rs2: 2,
      imm: 12,
    },
    {
      name: "sb 2, -12(1) (sign extends negatives)",
      rawInstruction: 0b1111111_00010_00001_000_10100_0100011,
      instruction: RV64i.SB,
      rd: undefined,
      rs1: 1,
      rs2: 2,
      imm: -12,
    },
  ],
  B: [
    {
      name: "beq 1, 2, 50",
      rawInstruction: 0b0_000001_00010_00001_000_1001_0_1100011,
      instruction: RV64i.BEQ,
      rd: undefined,
      rs1: 1,
      rs2: 2,
      imm: 50,
    },
    {
      name: "beq 1, 2, -50 (sign extends negatives)",
      rawInstruction: 0b1_111110_00010_00001_000_0111_1_1100011,
      instruction: RV64i.BEQ,
      rd: undefined,
      rs1: 1,
      rs2: 2,
      imm: -50,
    },
  ],
  U: [
    {
      name: "lui 5, 0x12345",
      rawInstruction: 0b00010010001101000101_00101_0110111,
      instruction: RV64i.LUI,
      rd: 5,
      rs1: undefined,
      rs2: undefined,
      imm: 0x12345000,
    },
    {
      name: "auipc 5, 0xfffff (sign extends negatives)",
      rawInstruction: 0b11111111111111111111_00101_0010111,
      instruction: RV64i.AUIPC,
      rd: 5,
      rs1: undefined,
      rs2: undefined,
      imm: -4096,
    },
  ],
  J: [
    {
      name: "jal 1, 250000",
      rawInstruction: 0b0_0001001000_0_00111101_00001_1101111,
      instruction: RV64i.JAL,
      rd: 1,
      rs1: undefined,
      rs2: undefined,
      imm: 250000,
    },
    {
      name: "jal 1, -250000 (sign extends negatives)",
      rawInstruction: 0b1_1110111000_1_11000010_00001_1101111,
      instruction: RV64i.JAL,
      rd: 1,
      rs1: undefined,
      rs2: undefined,
      imm: -250000,
    },
  ],
};

describe("Helper functions", () => {
  const PATTERN = 0b101110;
  const SIGN_BIT = 0x80000000;
  const ALL_ONES = 0xffffffff;
  const INT32_MAX = 0x7fffffff;

  it("extracts correct bits", () => {
    expect(bits(PATTERN, 0, 0)).toBe(0b0);
    expect(bits(PATTERN, 1, 1)).toBe(0b1);
    expect(bits(PATTERN, 3, 1)).toBe(0b111);
    expect(bits(PATTERN, 4, 1)).toBe(0b0111);
    expect(bits(PATTERN, 5, 3)).toBe(0b0101);

    // bit 31 must stay unsigned
    expect(bits(SIGN_BIT, 31, 31)).toBe(1);
    expect(bits(SIGN_BIT, 31, 0)).toBe(SIGN_BIT);
    expect(bits(ALL_ONES, 31, 0)).toBe(ALL_ONES);
    expect(bits(ALL_ONES, 31, 28)).toBe(0xf);
  });

  it("extracts correct signed bits", () => {
    expect(signedBits(PATTERN, 0, 0)).toBe(0);
    expect(signedBits(PATTERN, 1, 1)).toBe(-1);
    expect(signedBits(PATTERN, 3, 1)).toBe(-1);
    expect(signedBits(PATTERN, 4, 1)).toBe(0b0111);
    expect(signedBits(PATTERN, 5, 3)).toBe(-3);

    expect(signedBits(SIGN_BIT, 31, 31)).toBe(-1);
    expect(signedBits(SIGN_BIT, 31, 0)).toBe(-SIGN_BIT);
    expect(signedBits(INT32_MAX, 31, 0)).toBe(INT32_MAX);
    expect(signedBits(ALL_ONES, 31, 0)).toBe(-1);
  });
});

describe.each(Object.entries(testCases))("%s-type", (type, cases) => {
  it.each(cases)("$name", (testInstruction) => {
    const decoded = decodeAs[type as keyof typeof decodeAs](
      testInstruction.instruction,
      testInstruction.rawInstruction
    );

    const { instruction, rd, rs1, rs2, imm } = testInstruction;
    expect(decoded).toEqual({ instruction, rd: rd ?? 0, rs1: rs1 ?? 0, rs2: rs2 ?? 0, imm: imm ?? 0 });
    expect(Object.keys(decoded)).toEqual(["instruction", "rd", "rs1", "rs2", "imm", "extension"]);
  });
});
