import {
  CSR,
  Mode,
  MSTATUS_MIE,
  MSTATUS_MIE_MASK,
  MSTATUS_MPIE,
  MSTATUS_MPIE_MASK,
  MSTATUS_MPP,
  MSTATUS_MPP_MASK,
} from "../../constants";
import type { DecodedInstruction } from "../../decoded";
import type Hart from "../../hart";
import { unhandledInstruction } from "../extension";
import { Privileged } from "./instructions";

export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  if (decodedInstruction.instruction === Privileged.mret) {
    const mstatusOld = hart.csr[CSR.MSTATUS]; // Read the current mstatus
    const mpie = (mstatusOld >> MSTATUS_MPIE) & 1n;
    const newMode = Number((mstatusOld & MSTATUS_MPP_MASK) >> MSTATUS_MPP);

    let mstatus = mstatusOld;
    mstatus = (mstatus & ~MSTATUS_MIE_MASK) | (mpie << MSTATUS_MIE); // Set MIE to MPIE
    mstatus |= MSTATUS_MPIE_MASK; // Set MPIE to 1
    mstatus = (mstatus & ~MSTATUS_MPP_MASK) | (BigInt(Mode.Machine) << MSTATUS_MPP); // Set MPP to Machine mode

    hart.csr[CSR.MSTATUS] = mstatus; // Write back to mstatus
    hart.mode = newMode; // Set mode to MPP
    hart.programCounter = Number(hart.csr[0x341]); // Set PC to mepc
    return;
  }

  unhandledInstruction(decodedInstruction);
}
