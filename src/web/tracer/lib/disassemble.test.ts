import { expect, it } from "vitest";
import Hart from "../../../emulator/hart";
import Memory from "../../../emulator/memory";
import { callDepthChange, disassemble } from "./disassemble";

it("disassembles decoded, illegal, empty and unmapped words", () => {
  const memory = new Memory(12);
  memory.store32(0, 0x00100093); // addi ra, zero, 1
  memory.store32(4, 0xffffffff); // not an instruction
  memory.store32(8, 0xfe000ee3); // beq zero, zero, -4
  const hart = new Hart(memory);

  expect(disassemble(hart, 0)).toEqual({
    word: "00100093",
    name: "ADDI",
    operands: [
      ["rd", "ra"],
      ["rs1", "zero"],
      ["imm", "1"],
    ],
    target: undefined,
  });
  expect(disassemble(hart, 4)).toEqual({ word: "ffffffff", name: "illegal", operands: [] });
  memory.store32(4, 0);
  expect(disassemble(hart, 4)).toEqual({ word: "00000000", name: "empty", operands: [] });
  expect(disassemble(hart, 8).target).toBe(4);
  expect(disassemble(hart, 12)).toEqual({ word: "--------", name: "", operands: [] });
});

it("lists only the operands the instruction's format uses", () => {
  const memory = new Memory(12);
  memory.store32(0, 0x003100b3); // add ra, sp, gp
  memory.store32(4, 0x00112023); // sw ra, 0(sp)
  memory.store32(8, 0x000010b7); // lui ra, 1
  const hart = new Hart(memory);
  const keys = (address: number) => disassemble(hart, address).operands.map(([key]) => key);

  expect(keys(0)).toEqual(["rd", "rs1", "rs2"]);
  expect(keys(4)).toEqual(["rs1", "rs2", "imm"]);
  expect(keys(8)).toEqual(["rd", "imm"]);
});

it("classifies calls and returns", () => {
  const memory = new Memory(12);
  memory.store32(0, 0x008000ef); // jal ra, 8
  memory.store32(4, 0x00008067); // jalr zero, ra, 0 (ret)
  memory.store32(8, 0x00100093); // addi ra, zero, 1

  expect(callDepthChange(new Hart(memory, 0))).toBe(1);
  expect(callDepthChange(new Hart(memory, 4))).toBe(-1);
  expect(callDepthChange(new Hart(memory, 8))).toBe(0);
});
