import type { DecodedPrivileged } from "./decode";
import {
  CSR,
  Mode,
  MSTATUS_MIE,
  MSTATUS_MIE_MASK,
  MSTATUS_MPIE,
  MSTATUS_MPIE_MASK,
  MSTATUS_MPP,
  MSTATUS_MPP_MASK,
} from "@/emulator/constants";
import type Hart from "@/emulator/hart";
import { unhandledInstruction } from "@/emulator/extensions/extension";
import { Privileged } from "./instructions";

export function execute(decodedInstruction: DecodedPrivileged, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    case Privileged.mret: {
      const mstatusOld = hart.csr[CSR.MSTATUS]; // Read the current mstatus
      const mpie = (mstatusOld >> MSTATUS_MPIE) & 1n;
      const newMode = Number((mstatusOld & MSTATUS_MPP_MASK) >> MSTATUS_MPP);

      let mstatus = mstatusOld;
      mstatus = (mstatus & ~MSTATUS_MIE_MASK) | (mpie << MSTATUS_MIE); // Set MIE to MPIE
      mstatus |= MSTATUS_MPIE_MASK; // Set MPIE to 1
      mstatus = (mstatus & ~MSTATUS_MPP_MASK) | (BigInt(Mode.Machine) << MSTATUS_MPP); // Set MPP to Machine mode

      hart.csr[CSR.MSTATUS] = mstatus; // Write back to mstatus
      hart.mode = newMode; // Set mode to MPP
      hart.nextProgramCounter = Number(hart.csr[CSR.MEPC]); // Set PC to mepc
      break;
    }
    default:
      unhandledInstruction(decodedInstruction);
  }
}
