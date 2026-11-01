export const Cause = {
  InstructionMisaligned: 0,
  InstructionAccessFault: 1,
  IllegalInstruction: 2,
  Breakpoint: 3,
  LoadMisaligned: 4,
  LoadAccessFault: 5,
  StoreMisaligned: 6,
  StoreAccessFault: 7,
  EcallU: 8,
  EcallS: 9,
  EcallM: 11,
  InstructionPageFault: 12,
  LoadPageFault: 13,
  StorePageFault: 15,
} as const;
type Cause = (typeof Cause)[keyof typeof Cause];

export class Trap extends Error {
  readonly mcause: number;
  readonly tval: bigint;

  constructor(mcause: Cause, tval: bigint = 0n) {
    super(`Trap occured with cause: ${mcause} and tval: ${tval}`);
    this.mcause = mcause;
    this.tval = tval;
  }
}
