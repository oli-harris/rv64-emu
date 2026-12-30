import { beforeEach, describe, expect, it } from "vitest";
import { CSR, Mode } from "./constants";
import Hart from "./hart";
import Memory from "./memory";
import { Cause } from "./trap";

const ECALL = 0x00000073;
const MRET = 0x30200073;
const TRAP_HANDLER = 0x100;
const PROGRAM = 0x40; // not 0, so an unwritten mepc is noticed
const OUTSIDE_RAM = 0x1000;

// Written out rather than built from the MSTATUS masks, so a wrong mask fails the tests
const MIE = 0x8n;
const MPIE = 0x80n;
const MPP_MACHINE = 0x1800n;

let hart: Hart;

beforeEach(() => {
  hart = new Hart(new Memory(1024));
  hart.csr[CSR.MTVEC] = BigInt(TRAP_HANDLER);
  hart.csr[CSR.MSTATUS] = MIE;
});

describe("Trap", () => {
  it("disables interrupts and saves the previous state in mstatus", () => {
    hart.memory.store32(0, ECALL);
    hart.step();

    expect(hart.programCounter).toBe(TRAP_HANDLER);
    expect(hart.csr[CSR.MSTATUS]).toBe(MPP_MACHINE | MPIE);
  });

  it("mret restores the mode and the interrupt enable", () => {
    hart.memory.store32(0, ECALL);
    hart.memory.store32(TRAP_HANDLER, MRET);
    hart.step();
    hart.step();

    expect(hart.mode).toBe(Mode.Machine);
    expect(hart.csr[CSR.MSTATUS]).toBe(MPP_MACHINE | MPIE | MIE);
  });

  it("mret returns to mepc", () => {
    hart.csr[CSR.MEPC] = 0x200n;
    hart.memory.store32(0, MRET);
    hart.step();

    expect(hart.programCounter).toBe(0x200);
  });

  it.each([
    { name: "ecall", instruction: ECALL, cause: Cause.EcallM, tval: 0 },
    { name: "ebreak", instruction: 0x00100073, cause: Cause.Breakpoint, tval: 0 },
    { name: "illegal instruction", instruction: 0xffffffff, cause: Cause.IllegalInstruction, tval: 0xffffffff },
    { name: "jal x0, 2", instruction: 0x0020006f, cause: Cause.InstructionMisaligned, tval: PROGRAM + 2 },
    { name: "ld x3, 0(x1)", instruction: 0x0000b183, cause: Cause.LoadAccessFault, tval: OUTSIDE_RAM },
    { name: "sd x2, 0(x1)", instruction: 0x0020b023, cause: Cause.StoreAccessFault, tval: OUTSIDE_RAM },
  ])("$name records its cause, value and address", ({ instruction, cause, tval }) => {
    hart.programCounter = PROGRAM;
    hart.memory.store32(PROGRAM, instruction);
    hart.register.set(1, BigInt(OUTSIDE_RAM));
    hart.step();

    expect(hart.csr[CSR.MCAUSE]).toBe(BigInt(cause));
    expect(hart.csr[CSR.MTVAL]).toBe(BigInt(tval));
    expect(hart.csr[CSR.MEPC]).toBe(BigInt(PROGRAM));
    expect(hart.programCounter).toBe(TRAP_HANDLER);
  });

  it("fetching outside RAM is an instruction access fault", () => {
    hart.programCounter = OUTSIDE_RAM;
    hart.step();

    expect(hart.csr[CSR.MCAUSE]).toBe(BigInt(Cause.InstructionAccessFault));
    expect(hart.csr[CSR.MTVAL]).toBe(BigInt(OUTSIDE_RAM));
    expect(hart.csr[CSR.MEPC]).toBe(BigInt(OUTSIDE_RAM));
    expect(hart.programCounter).toBe(TRAP_HANDLER);
  });

  it("a faulting load leaves its destination register unchanged", () => {
    hart.memory.store32(0, 0x0000b183); // ld x3, 0(x1)
    hart.register.set(1, BigInt(OUTSIDE_RAM));
    hart.register.set(3, 7n);
    hart.step();

    expect(hart.register.get(3)).toBe(7n);
  });
});
