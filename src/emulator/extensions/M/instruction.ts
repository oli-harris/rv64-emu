export const M = {
  MUL: 0,
  MULH: 1,
  MULHSU: 2,
  MULHU: 3,
  DIV: 4,
  DIVU: 5,
  REM: 6,
  REMU: 7,
  MULW: 8,
  DIVW: 9,
  DIVUW: 10,
  REMW: 11,
  REMUW: 12,
} as const;

export type M = (typeof M)[keyof typeof M];
