import { OPCode } from "@/emulator/constants";
import { opcode, decodeAs, func3 } from "@/emulator/decoding";
import { Zicsr } from "./instructions";

export function decode(rawInstruction: number) {
  if (opcode(rawInstruction) != OPCode.SYSTEM) return null;

  switch (func3(rawInstruction)) {
    case 0b001:
      return decodeAs.IU(Zicsr.CSRRW, rawInstruction);
    case 0b010:
      return decodeAs.IU(Zicsr.CSRRS, rawInstruction);
    case 0b011:
      return decodeAs.IU(Zicsr.CSRRC, rawInstruction);
    case 0b101:
      return decodeAs.IU(Zicsr.CSRRWI, rawInstruction);
    case 0b110:
      return decodeAs.IU(Zicsr.CSRRSI, rawInstruction);
    case 0b111:
      return decodeAs.IU(Zicsr.CSRRCI, rawInstruction);
    default:
      return null;
  }
}

export type DecodedZicsr = NonNullable<ReturnType<typeof decode>>;
