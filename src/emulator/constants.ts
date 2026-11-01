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
} as const;

export const MSTATUS_MIE = 3n;
export const MSTATUS_MPIE = 7n;
export const MSTATUS_MPP = 11n;
export const MSTATUS_MPP_WIDTH = 2n;

export const MSTATUS_MIE_MASK = 1n << MSTATUS_MIE;
export const MSTATUS_MPIE_MASK = 1n << MSTATUS_MPIE;
export const MSTATUS_MPP_MASK = MSTATUS_MPP_WIDTH << MSTATUS_MPP;
