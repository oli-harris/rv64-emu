import { checkBit, Encoding, func3, imm12, opcode, type DecodedInstruction } from "../../encoding";
import { RV64i } from "./instructions";

// Opcodes
const OP_LUI = 0b01_101_11;
const OP_AUIPC = 0b00_101_11;
const OP_JAL = 0b11_011_11;
const OP_JALR = 0b11_001_11;
const OP_BRANCH = 0b11_000_11;
const OP_LOAD = 0b00_000_11;
const OP_STORE = 0b01_000_11;
const OP_OP_IMM = 0b00_100_11;
const OP_OP = 0b01_100_11;
const OP_MISC_MEM = 0b00_011_11;
const OP_SYSTEM = 0b11_100_11;

export function decode(rawInstruction: number): DecodedInstruction | null {
  switch (opcode(rawInstruction)) {
    case OP_LUI:
      return Encoding.U(RV64i.LUI, rawInstruction);
    case OP_AUIPC:
      return Encoding.U(RV64i.AUIPC, rawInstruction);
    case OP_JAL:
      return Encoding.J(RV64i.JAL, rawInstruction);
    case OP_JALR:
      return Encoding.I(RV64i.JALR, rawInstruction);
    case OP_BRANCH:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.B(RV64i.BEQ, rawInstruction);
        case 0b001:
          return Encoding.B(RV64i.BNE, rawInstruction);
        case 0b100:
          return Encoding.B(RV64i.BLT, rawInstruction);
        case 0b101:
          return Encoding.B(RV64i.BGE, rawInstruction);
        case 0b110:
          return Encoding.B(RV64i.BLTU, rawInstruction);
        case 0b111:
          return Encoding.B(RV64i.BGEU, rawInstruction);
      }
      break;
    case OP_LOAD:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.I(RV64i.LB, rawInstruction);
        case 0b001:
          return Encoding.I(RV64i.LH, rawInstruction);
        case 0b010:
          return Encoding.I(RV64i.LW, rawInstruction);
        case 0b100:
          return Encoding.I(RV64i.LBU, rawInstruction);
        case 0b101:
          return Encoding.I(RV64i.LHU, rawInstruction);
      }
      break;
    case OP_STORE:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.S(RV64i.SB, rawInstruction);
        case 0b001:
          return Encoding.S(RV64i.SH, rawInstruction);
        case 0b010:
          return Encoding.S(RV64i.SW, rawInstruction);
      }
      break;
    case OP_OP_IMM:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.I(RV64i.ADDI, rawInstruction);
        case 0b001:
          return Encoding.I(RV64i.SLLI, rawInstruction);
        case 0b010:
          return Encoding.I(RV64i.SLTI, rawInstruction);
        case 0b011:
          return Encoding.I(RV64i.SLTIU, rawInstruction);
        case 0b100:
          return Encoding.I(RV64i.XORI, rawInstruction);
        case 0b101:
          if (checkBit(rawInstruction, 30)) return Encoding.I(RV64i.SRAI, rawInstruction);
          return Encoding.I(RV64i.SRLI, rawInstruction);
        case 0b110:
          return Encoding.I(RV64i.ORI, rawInstruction);
        case 0b111:
          return Encoding.I(RV64i.ANDI, rawInstruction);
      }
      break;
    case OP_OP:
      switch (func3(rawInstruction)) {
        case 0b000:
          if (checkBit(rawInstruction, 30)) return Encoding.R(RV64i.SUB, rawInstruction);
          return Encoding.R(RV64i.ADD, rawInstruction);
        case 0b001:
          return Encoding.R(RV64i.SLL, rawInstruction);
        case 0b010:
          return Encoding.R(RV64i.SLT, rawInstruction);
        case 0b011:
          return Encoding.R(RV64i.SLTU, rawInstruction);
        case 0b100:
          return Encoding.R(RV64i.XOR, rawInstruction);
        case 0b101:
          if (checkBit(rawInstruction, 30)) return Encoding.R(RV64i.SRA, rawInstruction);
          return Encoding.R(RV64i.SRL, rawInstruction);
        case 0b110:
          return Encoding.R(RV64i.OR, rawInstruction);
        case 0b111:
          return Encoding.R(RV64i.AND, rawInstruction);
      }
      break;
    case OP_MISC_MEM:
      if (func3(rawInstruction) === 0b000) {
        switch (imm12(rawInstruction)) {
          case 0x833:
            return Encoding.I(RV64i.FENCE_ISO, rawInstruction);
          case 0x010:
            return Encoding.I(RV64i.PAUSE, rawInstruction);
          default:
            return Encoding.I(RV64i.FENCE, rawInstruction);
        }
      }
      break;
    case OP_SYSTEM:
      if (func3(rawInstruction) === 0b000) {
        switch (imm12(rawInstruction)) {
          case 0:
            return Encoding.I(RV64i.ECALL, rawInstruction);
          case 1:
            return Encoding.I(RV64i.EBREAK, rawInstruction);
        }
      }
      break;
  }

  return null;
}
