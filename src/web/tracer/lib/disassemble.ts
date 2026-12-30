import { OPCode } from "../../../emulator/constants";
import { opcode, type DecodedInstruction, type Operands } from "../../../emulator/decoding";
import { nameOfInstruction } from "../../../emulator/extensions/extension";
import { RV64i } from "../../../emulator/extensions/rv64i/instructions";
import type Hart from "../../../emulator/hart";

// prettier-ignore
export const ABI = [
  "zero", "ra", "sp", "gp", "tp", "t0", "t1", "t2", "s0", "s1", "a0", "a1", "a2", "a3", "a4", "a5",
  "a6", "a7", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "t3", "t4", "t5", "t6",
];

// target: where a pc-relative jump or branch goes
export type Disassembled = { word: string; name: string; operands: [key: string, value: string][]; target?: number };

const PC_RELATIVE: number[] = [RV64i.JAL, RV64i.BEQ, RV64i.BNE, RV64i.BLT, RV64i.BGE, RV64i.BLTU, RV64i.BGEU];
const LINK_REGISTERS = [1, 5]; // ra and t0, the standard calling convention's link registers

export function hex(value: number | bigint, digits: number): string {
  return value.toString(16).padStart(digits, "0");
}

// Decoded operands are 0 when unused, which looks the same as x0, so the format has to come from the opcode
function operandKeys(raw: number): ("rd" | "rs1" | "rs2" | "imm")[] {
  switch (opcode(raw)) {
    case OPCode.OP:
    case OPCode.OP_32:
      return ["rd", "rs1", "rs2"];
    case OPCode.STORE:
    case OPCode.BRANCH:
      return ["rs1", "rs2", "imm"];
    case OPCode.LUI:
    case OPCode.AUIPC:
    case OPCode.JAL:
      return ["rd", "imm"];
    default:
      return ["rd", "rs1", "imm"];
  }
}

// The raw word, mnemonic and decoded fields as the emulator sees them
export function disassemble(hart: Hart, address: number): Disassembled {
  let raw: number;
  try {
    raw = Number(hart.memory.loadU32(address));
  } catch {
    return { word: "--------", name: "", operands: [] };
  }
  // All zeros is architecturally illegal, but in practice it's untouched memory (padding, .bss), not bad code
  if (raw === 0) return { word: "00000000", name: "empty", operands: [] };

  try {
    const decoded = hart.decodeInstruction(raw) as DecodedInstruction & Operands;
    const operands = operandKeys(raw).map((key): [string, string] => [
      key,
      key === "imm" ? String(decoded.imm) : ABI[decoded[key]],
    ]);

    // Instruction numbers are only unique within an extension
    const jumps = decoded.extension?.instruction === RV64i && PC_RELATIVE.includes(decoded.instruction);
    const target = jumps ? address + decoded.imm : undefined;

    return { word: hex(raw, 8), name: nameOfInstruction(decoded), operands, target };
  } catch {
    return { word: hex(raw, 8), name: "illegal", operands: [] };
  }
}

// How the instruction at the pc changes the call depth: +1 for a call, -1 for a return, else 0
// shortcut: recognises only the standard jal/jalr link-register idioms, so hand-written returns through other registers are missed
export function callDepthChange(hart: Hart): number {
  try {
    const decoded = hart.decodeInstruction(hart.fetchInstruction()) as DecodedInstruction & Operands;
    if (decoded.extension?.instruction !== RV64i) return 0;
    if (decoded.instruction !== RV64i.JAL && decoded.instruction !== RV64i.JALR) return 0;

    const { rd, rs1 } = decoded; // rs1 is unused on JAL
    if (LINK_REGISTERS.includes(rd)) return 1;
    return decoded.instruction === RV64i.JALR && rd === 0 && LINK_REGISTERS.includes(rs1) ? -1 : 0;
  } catch {
    return 0;
  }
}
