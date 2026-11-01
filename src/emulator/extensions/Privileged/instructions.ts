export const Privileged = {
  mret: 0,
} as const;

export type Privileged = (typeof Privileged)[keyof typeof Privileged];
