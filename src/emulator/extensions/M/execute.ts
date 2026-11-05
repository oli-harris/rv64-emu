import type { DecodedInstruction, R } from "../../decoded";
import type Hart from "../../hart";
import { unhandledInstruction } from "../extension";
import { M } from "./instruction";

function div(val1: bigint, val2: bigint): bigint {
  if (val2 === 0n) return -1n;
  return val1 / val2;
}

function rem(val1: bigint, val2: bigint): bigint {
  if (val2 === 0n) return val1;
  return val1 % val2;
}

export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    case M.MUL: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 * val2;
      hart.register.set(rd, result);
      break;
    }
    case M.MULH: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      const result = (val1 * val2) >> 64n;
      hart.register.set(rd, result);
      break;
    }
    case M.MULHSU: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.get(rs2);

      const result = (val1 * val2) >> 64n;
      hart.register.set(rd, result);
      break;
    }
    case M.MULHU: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = (val1 * val2) >> 64n;
      hart.register.set(rd, result);
      break;
    }
    case M.DIV: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      const result = div(val1, val2);
      hart.register.set(rd, result);
      break;
    }
    case M.DIVU: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = div(val1, val2);
      hart.register.set(rd, result);
      break;
    }
    case M.REM: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      const result = rem(val1, val2);
      hart.register.set(rd, result);
      break;
    }
    case M.REMU: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = rem(val1, val2);
      hart.register.set(rd, result);
      break;
    }
    case M.MULW: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2);

      const result = val1 * val2;
      hart.register.setLower32(rd, result);
      break;
    }
    case M.DIVW: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getLower32Signed(rs1);
      const val2 = hart.register.getLower32Signed(rs2);

      const result = div(val1, val2);
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case M.DIVUW: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2);

      const result = div(val1, val2);
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case M.REMW: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getLower32Signed(rs1);
      const val2 = hart.register.getLower32Signed(rs2);

      const result = rem(val1, val2);
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case M.REMUW: {
      const { rd, rs1, rs2 } = decodedInstruction as R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2);

      const result = rem(val1, val2);
      hart.register.setLower32Signed(rd, result);
      break;
    }
    default:
      unhandledInstruction(decodedInstruction);
  }
}
