import type { DecodedInstruction } from "./encoding";
import type { Extension } from "./extensions/extension";
import RV64i from "./extensions/rv64i";
import Zicsr from "./extensions/Zicsr";
import type Memory from "./memory";
import Register from "./register";

export const Mode = {
  User: 0,
  Supervisor: 1,
  Machine: 3,
};

export default class Hart {
  memory: Memory;
  register: Register;
  csr: BigUint64Array;
  programCounter: number;
  extensions: Extension[] = [new RV64i(), new Zicsr()];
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

  decodeInstruction(instruction: number): DecodedInstruction | null {
    for (const extension of this.extensions) {
      const decoded = extension.decode(instruction);
      if (decoded) {
        decoded.extension = extension;
        return decoded;
      }
    }
    return null;
  }

  executeInstruction(decodedInstruction: DecodedInstruction) {
    decodedInstruction.extension!.execute(decodedInstruction, this);
  }

  step() {
    const instruction = this.fetchInstruction();
    this.nextProgramCounter = this.programCounter + 4;

    const decodedInstruction = this.decodeInstruction(instruction);
    if (!decodedInstruction) {
      throw new Error(
        `Unknown instruction: 0x${instruction.toString(16)} at PC: 0x${this.programCounter.toString(16)}`
      );
    }

    this.executeInstruction(decodedInstruction);

    this.programCounter = this.nextProgramCounter;
  }

  stepDebug() {
    const instruction = this.fetchInstruction();
    const decodedInstruction = this.decodeInstruction(instruction);

    const programCounterHex = `0x${this.programCounter.toString(16).padStart(8, "0")}`;
    const instructionHex = `0x${instruction.toString(16).padStart(8, "0")}`;
    const instructionName = decodedInstruction
      ? Object.entries(decodedInstruction.extension!.instruction).find(
          ([, v]) => v === decodedInstruction.instruction
        )?.[0]
      : "UNKNOWN";
    const extensionName = decodedInstruction?.extension?.name ?? "";

    console.log(`${programCounterHex}: ${instructionHex} ${instructionName} ${extensionName}`);

    this.step();
  }

  runCycles(maxCycles: bigint) {
    let cycles = BigInt(0);

    while (cycles < maxCycles) {
      this.step();
      cycles++;
    }
  }
}
