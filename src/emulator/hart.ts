import type { DecodedInstruction } from "./decoded";
import type { Extension } from "./extensions/extension";
import RV64i from "./extensions/rv64i";
import Zicsr from "./extensions/Zicsr";
import Privileged from "./extensions/Privileged";
import type Memory from "./memory";
import Register from "./register";
import { Trap } from "./trap";
import { CSR, Mode, MSTATUS_MIE, MSTATUS_MPIE, MSTATUS_MPIE_MASK, MSTATUS_MPP, MSTATUS_MPP_MASK } from "./constants";

export default class Hart {
  memory: Memory;
  register: Register;
  csr: BigUint64Array;
  programCounter: number;
  extensions: Extension[] = [new RV64i(), new Zicsr(), new Privileged()];
  mode: number;
  nextProgramCounter: number;

  constructor(memory: Memory, entry: number = 0) {
    this.memory = memory;
    this.register = new Register(32);
    this.csr = new BigUint64Array(4096);
    this.programCounter = entry;
    this.nextProgramCounter = entry;
    this.mode = Mode.Machine;
  }

  fetchInstruction() {
    const instruction = this.memory.load32(this.programCounter);
    return instruction;
  }

  decodeInstruction(instruction: number): DecodedInstruction {
    for (const extension of this.extensions) {
      const decoded = extension.decode(instruction);
      if (decoded) {
        decoded.extension = extension;
        return decoded;
      }
    }
    throw new Error(`Unknown instruction: 0x${instruction.toString(16)} at PC: 0x${this.programCounter.toString(16)}`);
  }

  executeInstruction(decodedInstruction: DecodedInstruction) {
    decodedInstruction.extension!.execute(decodedInstruction, this);
  }

  step() {
    try {
      // Fetch
      const instruction = this.fetchInstruction();
      this.nextProgramCounter = this.programCounter + 4;

      // Decode
      const decodedInstruction = this.decodeInstruction(instruction);

      // Execute
      this.executeInstruction(decodedInstruction);
      this.programCounter = this.nextProgramCounter;
    } catch (error) {
      if (error instanceof Trap) {
        // Trap
        this.takeTrap(error.mcause, error.tval);
      } else {
        // Error
        throw error;
      }
    }
  }

  stepDebug() {
    const programCounterHex = `0x${this.programCounter.toString(16).padStart(8, "0")}`;
    let text: string;

    try {
      const instruction = this.fetchInstruction();
      const decodedInstruction = this.decodeInstruction(instruction);

      const instructionHex = `0x${instruction.toString(16).padStart(8, "0")}`;
      const instructionName =
        Object.entries(decodedInstruction.extension!.instruction).find(
          ([, v]) => v === decodedInstruction.instruction
        )?.[0] ?? "UNKNOWN";
      const extensionName = decodedInstruction.extension?.name ?? "UNKNOWN_EXTENSION";

      text = `${instructionHex}\t${instructionName}\t(${extensionName})`;
    } catch (error) {
      text = `ERROR - ${(error as Error).message}`;
    }

    console.log(`${programCounterHex}:\t${text}`);

    this.step();
  }

  takeTrap(mcause: number, tval: bigint) {
    this.csr[CSR.MEPC] = BigInt(this.programCounter); // Save PC into mepc
    this.csr[CSR.MCAUSE] = BigInt(mcause); // Record cause in mcase
    this.csr[CSR.MTVAL] = tval; // Record trap value in mtval

    const mstatusOld = this.csr[CSR.MSTATUS]; // Read once
    const mie = (mstatusOld >> MSTATUS_MIE) & 1n;

    let mstatus = mstatusOld;
    mstatus = (mstatus & ~MSTATUS_MPIE_MASK) | (mie << MSTATUS_MPIE); // Set MPIE to MIE
    mstatus &= ~MSTATUS_MIE; // Clear MIE
    mstatus = (mstatus & ~MSTATUS_MPP_MASK) | (BigInt(this.mode) << MSTATUS_MPP); // Set MPP to current mode

    this.csr[CSR.MSTATUS] = mstatus; // Write back to mstatus
    this.mode = Mode.Machine; // Set mode to M-Mode
    this.programCounter = Number(this.csr[CSR.MTVEC]); // Set PC to mtvec
  }

  runCycles(maxCycles: bigint) {
    let cycles = BigInt(0);

    while (cycles < maxCycles) {
      this.step();
      cycles++;
    }
  }
}
