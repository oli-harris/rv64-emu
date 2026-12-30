import { OPCode } from "@/emulator/constants";
import { decodeAs, func3, func7, opcode } from "@/emulator/decoding";
import { M } from "./instruction";

export function decode(rawInstruction: number) {
  switch (opcode(rawInstruction)) {
    case OPCode.OP: {
      if (func7(rawInstruction) !== 1) return null;

      switch (func3(rawInstruction)) {
        case 0b000:
          return decodeAs.R(M.MUL, rawInstruction);
        case 0b001:
          return decodeAs.R(M.MULH, rawInstruction);
        case 0b010:
          return decodeAs.R(M.MULHSU, rawInstruction);
        case 0b011:
          return decodeAs.R(M.MULHU, rawInstruction);
        case 0b100:
          return decodeAs.R(M.DIV, rawInstruction);
        case 0b101:
          return decodeAs.R(M.DIVU, rawInstruction);
        case 0b110:
          return decodeAs.R(M.REM, rawInstruction);
        case 0b111:
          return decodeAs.R(M.REMU, rawInstruction);
        default:
          return null;
      }
    }
    case OPCode.OP_32: {
      if (func7(rawInstruction) !== 1) return null;

      switch (func3(rawInstruction)) {
        case 0b000:
          return decodeAs.R(M.MULW, rawInstruction);
        case 0b100:
          return decodeAs.R(M.DIVW, rawInstruction);
        case 0b101:
          return decodeAs.R(M.DIVUW, rawInstruction);
        case 0b110:
          return decodeAs.R(M.REMW, rawInstruction);
        case 0b111:
          return decodeAs.R(M.REMUW, rawInstruction);
        default:
          return null;
      }
    }
    default:
      return null;
  }
}

export type DecodedM = NonNullable<ReturnType<typeof decode>>;
