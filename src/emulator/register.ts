export default class Register {
  private registers: BigUint64Array;

  constructor(size: number) {
    this.registers = new BigUint64Array(size);
  }

  set(index: number, value: bigint) {
    if (index === 0) return; // x0 is always zero

    this.registers[index] = BigInt.asUintN(64, value);
  }

  get(index: number): bigint {
    return this.registers[index];
  }

  getSigned(index: number): bigint {
    return BigInt.asIntN(64, this.registers[index]);
  }
}
