import { decodeAs } from "@/emulator/decoding";
import { Privileged } from "./instructions";

const MRET = 0x30200073;

export function decode(rawInstruction: number) {
  if (rawInstruction === MRET) {
    return decodeAs.I(Privileged.mret, rawInstruction);
  }

  return null;
}

export type DecodedPrivileged = NonNullable<ReturnType<typeof decode>>;
