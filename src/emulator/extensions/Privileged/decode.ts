import { decodeAs } from "@/emulator/decoding";
import { Privileged } from "./instructions";

export function decode(rawInstruction: number) {
  if (rawInstruction === 0x30200073) {
    return decodeAs.I(Privileged.mret, rawInstruction);
  }

  return null;
}

export type DecodedPrivileged = NonNullable<ReturnType<typeof decode>>;
