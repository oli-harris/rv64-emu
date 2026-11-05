import { OPCode } from "../../constants";
import type { DecodedInstruction } from "../../decoded";
import { Encoding, func3, func7, opcode } from "../../encoding";
import { M } from "./instruction";

export function decode(rawInstruction: number): DecodedInstruction | null {
  switch (opcode(rawInstruction)) {
    case OPCode.OP: {
      if (func7(rawInstruction) !== 1) return null;

      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.R(M.MUL, rawInstruction);
        case 0b001:
          return Encoding.R(M.MULH, rawInstruction);
        case 0b010:
          return Encoding.R(M.MULHSU, rawInstruction);
        case 0b011:
          return Encoding.R(M.MULHU, rawInstruction);
        case 0b100:
          return Encoding.R(M.DIV, rawInstruction);
        case 0b101:
          return Encoding.R(M.DIVU, rawInstruction);
        case 0b110:
          return Encoding.R(M.REM, rawInstruction);
        case 0b111:
          return Encoding.R(M.REMU, rawInstruction);
        default:
          return null;
      }
    }
    case OPCode.OP_32: {
      if (func7(rawInstruction) !== 1) return null;

      switch (func3(rawInstruction)) {
        case 0b000:
          return Encoding.R(M.MULW, rawInstruction);
        case 0b100:
          return Encoding.R(M.DIVW, rawInstruction);
        case 0b101:
          return Encoding.R(M.DIVUW, rawInstruction);
        case 0b110:
          return Encoding.R(M.REMW, rawInstruction);
        case 0b111:
          return Encoding.R(M.REMUW, rawInstruction);
        default:
          return null;
      }
    }
    default:
      return null;
  }
}
