export function trap_instruction_address_misaligned() {
  throw new Error(`Instruction address misaligned`);
}

export function trap_memory_out_of_bounds() {
  throw new Error(`Memory access out of bounds`);
}

export function trap_unimplemented_instruction() {
  throw new Error(`Unimplemented instruction`);
}
