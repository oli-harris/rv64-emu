import type { DecodedZicsr } from "./decode";
import type Hart from "@/emulator/hart";
import { unhandledInstruction } from "@/emulator/extensions/extension";
import { Zicsr } from "./instructions";

// Current implementation runs at M-Mode, so no privilege checks are performed.
export function execute(decodedInstruction: DecodedZicsr, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    case Zicsr.CSRRW: {
      const { rd, rs1, imm } = decodedInstruction;

      if (rd === 0) {
        hart.csr[imm] = hart.register.get(rs1);
      } else {
        const oldValue = hart.csr[imm];
        hart.csr[imm] = hart.register.get(rs1);
        hart.register.set(rd, oldValue);
      }
      break;
    }
    case Zicsr.CSRRS: {
      const { rd, rs1, imm } = decodedInstruction;

      hart.register.set(rd, hart.csr[imm]);
      if (rs1 !== 0) {
        hart.csr[imm] |= hart.register.get(rs1);
      }
      break;
    }
    case Zicsr.CSRRC: {
      const { rd, rs1, imm } = decodedInstruction;

      hart.register.set(rd, hart.csr[imm]);
      if (rs1 !== 0) {
        hart.csr[imm] &= ~hart.register.get(rs1);
      }
      break;
    }
    case Zicsr.CSRRWI: {
      const { rd, rs1: uimm, imm: csr } = decodedInstruction;

      if (rd !== 0) {
        hart.register.set(rd, hart.csr[csr]);
      }
      hart.csr[csr] = BigInt(uimm);
      break;
    }
    case Zicsr.CSRRSI: {
      const { rd, rs1: uimm, imm: csr } = decodedInstruction;

      hart.register.set(rd, hart.csr[csr]);
      if (uimm !== 0) {
        hart.csr[csr] |= BigInt(uimm);
      }
      break;
    }
    case Zicsr.CSRRCI: {
      const { rd, rs1: uimm, imm: csr } = decodedInstruction;

      hart.register.set(rd, hart.csr[csr]);
      if (uimm !== 0) {
        hart.csr[csr] &= ~BigInt(uimm);
      }
      break;
    }
    default:
      unhandledInstruction(decodedInstruction);
  }
}
