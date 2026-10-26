import type { DecodedInstruction } from "../../encoding";
import type Hart from "../../hart";
import { Zicsr } from "./instructions";

// Current implementation runs at M-Mode, so no privilege checks are performed.
export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    case Zicsr.CSRRW: {
      const rs1 = decodedInstruction.rs1!;
      const rd = decodedInstruction.rd!;
      const imm = decodedInstruction.imm!;

      if (rd === 0) {
        hart.csr[imm] = hart.register.get(rs1);
      } else {
        const oldValue = hart.csr[imm];
        hart.csr[imm] = hart.register.get(rs1);
        hart.register.set(decodedInstruction.rd!, oldValue);
      }
      break;
    }
    case Zicsr.CSRRS: {
      const rs1 = decodedInstruction.rs1!;
      const rd = decodedInstruction.rd!;
      const imm = decodedInstruction.imm!;

      hart.register.set(rd, hart.csr[imm]);
      if (rs1 !== 0) {
        hart.csr[imm] |= hart.register.get(rs1);
      }
      break;
    }
    case Zicsr.CSRRC: {
      const rs1 = decodedInstruction.rs1!;
      const rd = decodedInstruction.rd!;
      const imm = decodedInstruction.imm!;

      hart.register.set(rd, hart.csr[imm]);
      if (rs1 !== 0) {
        hart.csr[imm] &= ~hart.register.get(rs1);
      }
      break;
    }
    case Zicsr.CSRRWI: {
      const rd = decodedInstruction.rd!;
      const csr = decodedInstruction.imm!;
      const uimm = decodedInstruction.rs1!;

      if (rd !== 0) {
        hart.register.set(rd, hart.csr[csr]);
      }
      hart.csr[csr] = BigInt(uimm);
      break;
    }
    case Zicsr.CSRRSI: {
      const rd = decodedInstruction.rd!;
      const csr = decodedInstruction.imm!;
      const uimm = decodedInstruction.rs1!;

      hart.register.set(rd, hart.csr[csr]);
      if (uimm !== 0) {
        hart.csr[csr] |= BigInt(uimm);
      }
      break;
    }
    case Zicsr.CSRRCI: {
      const rd = decodedInstruction.rd!;
      const csr = decodedInstruction.imm!;
      const uimm = decodedInstruction.rs1!;

      hart.register.set(rd, hart.csr[csr]);
      if (uimm !== 0) {
        hart.csr[csr] &= ~BigInt(uimm);
      }
      break;
    }
    default:
      throw new Error(`Unimplemented instruction`);
  }
}
