import type { DecodedInstruction } from "../../decoded";
import type * as Decoded from "../../decoded";
import { instructionMisaligned } from "../../encoding";
import type Hart from "../../hart";
import { Cause, Trap } from "../../trap";
import { unhandledInstruction } from "../extension";
import { RV64i } from "./instructions";

const SHAMT_MASK = 0x3fn; // 6 bits for RV64
const SHAMTW_MASK = 0x1fn; // 5 bits for RV32

function branchCondition(hart: Hart, offset: number, condition: boolean): void {
  if (!condition) return;

  const targetAddress = hart.programCounter + offset;
  if (instructionMisaligned(targetAddress)) throw new Trap(Cause.InstructionMisaligned, BigInt(targetAddress));

  hart.nextProgramCounter = targetAddress;
}

function addressSum(address: bigint, offset: number): number {
  return Number(BigInt.asUintN(64, address + BigInt(offset)));
}

export function execute(decodedInstruction: DecodedInstruction, hart: Hart): void {
  switch (decodedInstruction.instruction) {
    case RV64i.LUI: {
      const { rd, imm } = decodedInstruction as Decoded.U;

      hart.register.set(rd, BigInt(imm));
      break;
    }
    case RV64i.AUIPC: {
      const { rd, imm } = decodedInstruction as Decoded.U;

      const result = BigInt(hart.programCounter) + BigInt(imm);
      hart.register.set(rd, result);
      break;
    }
    case RV64i.JAL: {
      const { rd, imm: offset } = decodedInstruction as Decoded.J;

      const targetAddress = hart.programCounter + offset;
      if (instructionMisaligned(targetAddress)) throw new Trap(Cause.InstructionMisaligned, BigInt(targetAddress));

      const returnAddress = hart.programCounter + 4;

      hart.nextProgramCounter = targetAddress;
      hart.register.set(rd, BigInt(returnAddress));
      break;
    }
    case RV64i.JALR: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;
      const baseAddress = hart.register.get(rs1);
      const targetAddress = Number(BigInt.asUintN(64, baseAddress + BigInt(offset)) & ~1n);
      if (instructionMisaligned(targetAddress)) throw new Trap(Cause.InstructionMisaligned, BigInt(targetAddress));

      const returnAddress = hart.programCounter + 4;

      hart.nextProgramCounter = targetAddress;
      hart.register.set(rd, BigInt(returnAddress));
      break;
    }
    case RV64i.BEQ: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      branchCondition(hart, imm, val1 === val2);
      break;
    }
    case RV64i.BNE: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      branchCondition(hart, imm, val1 !== val2);
      break;
    }
    case RV64i.BLT: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      branchCondition(hart, imm, val1 < val2);
      break;
    }
    case RV64i.BGE: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      branchCondition(hart, imm, val1 >= val2);
      break;
    }
    case RV64i.BLTU: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      branchCondition(hart, imm, val1 < val2);
      break;
    }
    case RV64i.BGEU: {
      const { rs1, rs2, imm } = decodedInstruction as Decoded.B;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      branchCondition(hart, imm, val1 >= val2);
      break;
    }
    case RV64i.LB: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.load8(targetAddress);

      hart.register.set(rd, BigInt(value));
      break;
    }
    case RV64i.LH: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.load16(targetAddress);

      hart.register.set(rd, BigInt(value));
      break;
    }
    case RV64i.LW: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.load32(targetAddress);

      hart.register.set(rd, BigInt(value));
      break;
    }
    case RV64i.LBU: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.loadU8(targetAddress);

      hart.register.set(rd, BigInt(value));
      break;
    }
    case RV64i.LHU: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.loadU16(targetAddress);

      hart.register.set(rd, BigInt(value));
      break;
    }
    case RV64i.SB: {
      const { rs1, rs2, imm: offset } = decodedInstruction as Decoded.S;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = BigInt.asUintN(8, hart.register.get(rs2));

      hart.memory.store8(targetAddress, Number(value));
      break;
    }
    case RV64i.SH: {
      const { rs1, rs2, imm: offset } = decodedInstruction as Decoded.S;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = BigInt.asUintN(16, hart.register.get(rs2));

      hart.memory.store16(targetAddress, Number(value));
      break;
    }
    case RV64i.SW: {
      const { rs1, rs2, imm: offset } = decodedInstruction as Decoded.S;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.register.getLower32(rs2);

      hart.memory.store32(targetAddress, Number(value));
      break;
    }
    case RV64i.ADDI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.get(rs1);
      const val2 = BigInt(imm);

      const result = val1 + val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SLTI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.getSigned(rs1);
      const val2 = BigInt(imm);

      const result = val1 < val2 ? 1n : 0n;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SLTIU: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.get(rs1);
      const val2 = BigInt.asUintN(64, BigInt(imm));

      const result = val1 < val2 ? 1n : 0n;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.XORI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.get(rs1);
      const val2 = BigInt(imm);

      const result = val1 ^ val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.ORI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.get(rs1);
      const val2 = BigInt(imm);

      const result = val1 | val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.ANDI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;
      const val1 = hart.register.get(rs1);
      const val2 = BigInt(imm);

      const result = val1 & val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.ADD: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 + val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SUB: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 - val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SLL: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2) & SHAMT_MASK;

      const result = val1 << val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SLT: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.getSigned(rs2);

      const result = val1 < val2 ? 1n : 0n;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SLTU: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 < val2 ? 1n : 0n;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.XOR: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 ^ val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SRL: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2) & SHAMT_MASK;

      const result = val1 >> val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.SRA: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getSigned(rs1);
      const val2 = hart.register.get(rs2) & SHAMT_MASK;

      const result = BigInt.asIntN(64, val1 >> val2);
      hart.register.set(rd, result);
      break;
    }
    case RV64i.OR: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;

      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);
      const result = val1 | val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.AND: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.get(rs1);
      const val2 = hart.register.get(rs2);

      const result = val1 & val2;
      hart.register.set(rd, result);
      break;
    }
    case RV64i.FENCE:
      // no-op
      break;
    case RV64i.FENCE_TSO:
      // no-op
      break;
    // case RV64i.PAUSE:
    case RV64i.ECALL: {
      switch (hart.mode) {
        case 0:
          throw new Trap(Cause.EcallU);
        case 1:
          throw new Trap(Cause.EcallS);
        case 3:
          throw new Trap(Cause.EcallM);
        default:
          throw new Trap(Cause.EcallM);
      }
      break;
    }
    // case RV64i.EBREAK:

    case RV64i.LWU: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.loadU32(targetAddress);

      hart.register.set(rd, value);
      break;
    }
    case RV64i.LD: {
      const { rd, rs1, imm: offset } = decodedInstruction as Decoded.I;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.memory.load64(targetAddress);

      hart.register.set(rd, value);
      break;
    }
    case RV64i.SD: {
      const { rs1, rs2, imm: offset } = decodedInstruction as Decoded.S;

      const baseAddress = hart.register.get(rs1);
      const targetAddress = addressSum(baseAddress, offset);
      const value = hart.register.get(rs2);

      hart.memory.store64(targetAddress, value);
      break;
    }
    case RV64i.SLLI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMT_MASK;
      const val = hart.register.get(rs1);
      const result = val << shamt;

      hart.register.set(rd, result);
      break;
    }
    case RV64i.SRLI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMT_MASK;
      const val = hart.register.get(rs1);
      const result = val >> shamt;

      hart.register.set(rd, result);
      break;
    }
    case RV64i.SRAI: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMT_MASK;
      const val = hart.register.getSigned(rs1);
      const result = BigInt.asIntN(64, val >> shamt);

      hart.register.set(rd, result);
      break;
    }
    case RV64i.ADDIW: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const val1 = hart.register.getLower32(rs1);
      const val2 = BigInt(imm);
      const result = val1 + val2;

      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SLLIW: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMTW_MASK;
      const val = hart.register.getLower32(rs1);
      const result = val << shamt;

      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SRLIW: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMTW_MASK;
      const val = hart.register.getLower32(rs1);
      const result = val >> shamt;

      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SRAIW: {
      const { rd, rs1, imm } = decodedInstruction as Decoded.I;

      const shamt = BigInt(imm) & SHAMTW_MASK;
      const val = hart.register.getLower32Signed(rs1);
      const result = val >> shamt;

      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.ADDW: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2);

      const result = val1 + val2;
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SUBW: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2);

      const result = val1 - val2;
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SLLW: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2) & SHAMTW_MASK;

      const result = val1 << val2;
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SRLW: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getLower32(rs1);
      const val2 = hart.register.getLower32(rs2) & SHAMTW_MASK;

      const result = val1 >> val2;
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.SRAW: {
      const { rd, rs1, rs2 } = decodedInstruction as Decoded.R;
      const val1 = hart.register.getLower32Signed(rs1);
      const val2 = hart.register.getLower32(rs2) & SHAMTW_MASK;

      const result = val1 >> val2;
      hart.register.setLower32Signed(rd, result);
      break;
    }
    case RV64i.FENCE_I:
      // no-op
      break;
    default:
      unhandledInstruction(decodedInstruction);
  }
}
