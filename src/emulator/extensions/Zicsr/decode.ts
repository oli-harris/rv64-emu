import { OPCode } from "../../constants";
import type { DecodedInstruction } from "../../decoded";
import { opcode, Encoding, func3 } from "../../encoding";
import { Zicsr } from "./instructions";

export function decode(rawInstruction: number): DecodedInstruction | null {
  if (opcode(rawInstruction) != OPCode.SYSTEM) return null;

  switch (func3(rawInstruction)) {
    case 0b001:
      return Encoding.IU(Zicsr.CSRRW, rawInstruction);
    case 0b010:
      return Encoding.IU(Zicsr.CSRRS, rawInstruction);
    case 0b011:
      return Encoding.IU(Zicsr.CSRRC, rawInstruction);
    case 0b101:
      return Encoding.IU(Zicsr.CSRRWI, rawInstruction);
    case 0b110:
      return Encoding.IU(Zicsr.CSRRSI, rawInstruction);
    case 0b111:
      return Encoding.IU(Zicsr.CSRRCI, rawInstruction);
    default:
      return null;
  }
}
