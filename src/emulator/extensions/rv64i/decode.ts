import { OPCode } from "../../constants";
import type { DecodedInstruction } from "../../decoded";
import { checkBit, Encoding, func3, func7, imm12, imm12U, opcode } from "../../encoding";
import { RV64i } from "./instructions";

export function decode(rawInstruction: number): DecodedInstruction | null {
  switch (opcode(rawInstruction)) {
    case OPCode.LUI:
      return Encoding.U(RV64i.LUI, rawInstruction);
    case OPCode.AUIPC:
      return Encoding.U(RV64i.AUIPC, rawInstruction);
    case OPCode.JAL:
      return Encoding.J(RV64i.JAL, rawInstruction);
    case OPCode.JALR:
      if (func3(rawInstruction) === 0b000) return Encoding.I(RV64i.JALR, rawInstruction);
      return null;
    case OPCode.BRANCH:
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
        default:
          return null;
      }
    case OPCode.LOAD:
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
        case 0b110:
          return Encoding.I(RV64i.LWU, rawInstruction);
        case 0b011:
          return Encoding.I(RV64i.LD, rawInstruction);
        default:
          return null;
      }
    case OPCode.STORE:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.S(RV64i.SB, rawInstruction);
        case 0b001:
          return Encoding.S(RV64i.SH, rawInstruction);
        case 0b010:
          return Encoding.S(RV64i.SW, rawInstruction);
        case 0b011:
          return Encoding.S(RV64i.SD, rawInstruction);
        default:
          return null;
      }
    case OPCode.OP_IMM:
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
        default:
          return null;
      }
    case OPCode.OP:
      switch ((func7(rawInstruction) << 3) | func3(rawInstruction)) {
        case 0b0000000_000:
          return Encoding.R(RV64i.ADD, rawInstruction);
        case 0b0100000_000:
          return Encoding.R(RV64i.SUB, rawInstruction);
        case 0b0000000_001:
          return Encoding.R(RV64i.SLL, rawInstruction);
        case 0b0000000_010:
          return Encoding.R(RV64i.SLT, rawInstruction);
        case 0b0000000_011:
          return Encoding.R(RV64i.SLTU, rawInstruction);
        case 0b0000000_100:
          return Encoding.R(RV64i.XOR, rawInstruction);
        case 0b0000000_101:
          return Encoding.R(RV64i.SRL, rawInstruction);
        case 0b0100000_101:
          return Encoding.R(RV64i.SRA, rawInstruction);
        case 0b0000000_110:
          return Encoding.R(RV64i.OR, rawInstruction);
        case 0b0000000_111:
          return Encoding.R(RV64i.AND, rawInstruction);
        default:
          return null;
      }
    case OPCode.OP_IMM_32:
      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.I(RV64i.ADDIW, rawInstruction);
        case 0b001:
          return Encoding.I(RV64i.SLLIW, rawInstruction);
        case 0b101:
          if (checkBit(rawInstruction, 30)) return Encoding.I(RV64i.SRAIW, rawInstruction);
          return Encoding.I(RV64i.SRLIW, rawInstruction);
        default:
          return null;
      }
    case OPCode.OP_32:
      switch ((func7(rawInstruction) << 3) | func3(rawInstruction)) {
        case 0b0000000_000:
          return Encoding.R(RV64i.ADDW, rawInstruction);
        case 0b0100000_000:
          return Encoding.R(RV64i.SUBW, rawInstruction);
        case 0b0000000_001:
          return Encoding.R(RV64i.SLLW, rawInstruction);
        case 0b0000000_101:
          return Encoding.R(RV64i.SRLW, rawInstruction);
        case 0b0100000_101:
          return Encoding.R(RV64i.SRAW, rawInstruction);
        default:
          return null;
      }
    case OPCode.MISC_MEM: {
      switch (func3(rawInstruction)) {
        case 0b000:
          switch (imm12U(rawInstruction)) {
            case 0x833:
              return Encoding.I(RV64i.FENCE_TSO, rawInstruction);
            case 0x010:
              return Encoding.I(RV64i.PAUSE, rawInstruction);
            default:
              return Encoding.I(RV64i.FENCE, rawInstruction);
          }
        case 0b001:
          return Encoding.I(RV64i.FENCE_I, rawInstruction);
        default:
          return null;
      }
    }
    case OPCode.SYSTEM:
      if (func3(rawInstruction) !== 0b000) return null;

      switch (imm12(rawInstruction)) {
        case 0:
          return Encoding.I(RV64i.ECALL, rawInstruction);
        case 1:
          return Encoding.I(RV64i.EBREAK, rawInstruction);
        default:
          return null;
      }
    default:
      return null;
  }
}
