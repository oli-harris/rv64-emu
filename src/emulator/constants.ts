export const Mode = {
  User: 0,
  Supervisor: 1,
  Machine: 3,
} as const;
export type Mode = (typeof Mode)[keyof typeof Mode];

export const CSR = {
  MSTATUS: 0x300,
  MTVEC: 0x305,
  MEPC: 0x341,
  MCAUSE: 0x342,
  MTVAL: 0x343,
  MCYCLE: 0xb00,
  MINSTRET: 0xb02,
} as const;

export const CSR_COUNT = 1 << 12;

export const MSTATUS_MIE = 3n;
export const MSTATUS_MPIE = 7n;
export const MSTATUS_MPP = 11n;
export const MSTATUS_MPP_WIDTH = 2n;

export const MSTATUS_MIE_MASK = 1n << MSTATUS_MIE;
export const MSTATUS_MPIE_MASK = 1n << MSTATUS_MPIE;
export const MSTATUS_MPP_MASK = ((1n << MSTATUS_MPP_WIDTH) - 1n) << MSTATUS_MPP;

export const OPCode = {
  LUI: 0b01_101_11,
  AUIPC: 0b00_101_11,
  JAL: 0b11_011_11,
  JALR: 0b11_001_11,
  BRANCH: 0b11_000_11,
  LOAD: 0b00_000_11,
  STORE: 0b01_000_11,
  OP_IMM: 0b00_100_11,
  OP: 0b01_100_11,
  OP_IMM_32: 0b00_110_11,
  OP_32: 0b01_110_11,
  MISC_MEM: 0b00_011_11,
  SYSTEM: 0b11_100_11,
} as const;
export type OPCode = (typeof OPCode)[keyof typeof OPCode];

export const SYS_WRITE = 64n;
