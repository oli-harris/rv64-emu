import type { DecodedInstruction } from "../../decoded";
import type Hart from "../../hart";
import { unhandledInstruction } from "../extension";
import { M } from "./instruction";

export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    // case M.MUL:
    // case M.MULH:
    // case M.MULHSU:
    // case M.MULHU:
    // case M.DIV:
    // case M.DIVU:
    // case M.REM:
    // case M.REMU:
    // case M.MULW:
    // case M.DIVW:
    // case M.DIVUW:
    // case M.REMW:
    // case M.REMUW :
    default:
      unhandledInstruction(decodedInstruction);
  }
}
