import type { DecodedInstruction } from "../../decoded";
import type * as Decoded from "../../decoded";
import type Hart from "../../hart";
import { RV64i } from "./instructions";

export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    // case RV64i.LUI:
    // case RV64i.AUIPC:
    // case RV64i.JAL:
    // case RV64i.JALR:
    // case RV64i.BEQ:
    // case RV64i.BNE:
    // case RV64i.BLT:
    // case RV64i.BGE:
    // case RV64i.BLTU:
    // case RV64i.BGEU:
    // case RV64i.LB:
    // case RV64i.LH:
    // case RV64i.LW:
    // case RV64i.LBU:
    // case RV64i.LHU:
    // case RV64i.SB:
    // case RV64i.SH:
    // case RV64i.SW:
    case RV64i.ADDI: {
      const { rs1, rd, imm } = decodedInstruction as Decoded.I;

      const val1 = hart.register.get(rs1);
      const val2 = BigInt(imm);
      const result = val1 + val2;
      hart.register.set(rd, result);
      break;
    }
    // case RV64i.SLTI:
    // case RV64i.SLTIU:
    // case RV64i.XORI:
    // case RV64i.ORI:
    // case RV64i.ANDI:
    // case RV64i.SLLI:
    // case RV64i.SRLI:
    // case RV64i.SRAI:
    case RV64i.ADD: {
      const { rs1, rs2, rd } = decodedInstruction as Decoded.R;

      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);
      const result = val1 + val2;
      hart.register.set(rd, result);
      break;
    }
    // case RV64i.SUB:
    // case RV64i.SLL:
    // case RV64i.SLT:
    // case RV64i.SLTU:
    // case RV64i.XOR:
    // case RV64i.SRL:
    // case RV64i.SRA:
    // case RV64i.OR:
    // case RV64i.AND:
    // case RV64i.FENCE:
    // case RV64i.FENCE_ISO:
    // case RV64i.PAUSE:
    // case RV64i.ECALL:
    // case RV64i.EBREAK:
    default:
      throw new Error(`Unimplemented instruction`);
  }
}
