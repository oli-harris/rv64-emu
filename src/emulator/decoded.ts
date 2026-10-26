import type { Extension } from "./extensions/extension";

export type R = { rd: number; rs1: number; rs2: number };
export type I = { rd: number; rs1: number; imm: number };
export type IU = { rd: number; rs1: number; imm: number };
export type S = { rs1: number; rs2: number; imm: number };
export type B = { rs1: number; rs2: number; imm: number };
export type U = { rd: number; imm: number };
export type J = { rd: number; imm: number };

export type DecodedInstruction = (R | I | IU | S | B | U | J) & { instruction: number; extension?: Extension };
