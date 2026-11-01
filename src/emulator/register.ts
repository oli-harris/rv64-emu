export default class Register {
  // No bounds checking, as instructions can only hold 5 bits (0-31) for register indices.
  private registers: BigUint64Array;

  constructor(size: number) {
    this.registers = new BigUint64Array(size);
  }

  set(index: number, value: bigint) {
    if (index === 0) return; // x0 is always zero

    this.registers[index] = BigInt.asUintN(64, value);
  }

  setLower32(index: number, value: bigint) {
    if (index === 0) return; // x0 is always zero

    this.registers[index] = BigInt.asUintN(32, value);
  }

  setLower32Signed(index: number, value: bigint) {
    if (index === 0) return; // x0 is always zero

    this.registers[index] = BigInt.asIntN(32, value);
  }

  get(index: number): bigint {
    return this.registers[index];
  }

  getSigned(index: number): bigint {
    return BigInt.asIntN(64, this.registers[index]);
  }

  getLower32(index: number): bigint {
    return BigInt.asUintN(32, this.registers[index]);
  }

  getLower32Signed(index: number): bigint {
    return BigInt.asIntN(32, this.registers[index]);
  }
}
