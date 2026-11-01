import type { DecodedInstruction } from "../../decoded";
import { Encoding } from "../../encoding";
import { Privileged } from "./instructions";

export function decode(rawInstruction: number): DecodedInstruction | null {
  if (rawInstruction === 0x30200073) {
    return Encoding.I(Privileged.mret, rawInstruction);
  }

  return null;
}
