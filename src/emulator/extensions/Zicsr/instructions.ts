export const Zicsr = {
  CSRRW: 0,
  CSRRS: 1,
  CSRRC: 2,
  CSRRWI: 3,
  CSRRSI: 4,
  CSRRCI: 5,
} as const;

export type Zicsr = (typeof Zicsr)[keyof typeof Zicsr];
