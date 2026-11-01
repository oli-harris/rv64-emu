import { Cause, Trap } from "./trap";

export default class Memory {
  size: number;
  offset: number;
  buffer: ArrayBuffer;
  view: DataView;

  constructor(size: number, offset: number = 0) {
    this.size = size; // support up to 2^53 - 1 bytes
    this.offset = offset;
    this.buffer = new ArrayBuffer(this.size);
    this.view = new DataView(this.buffer);
  }

  withinBounds(address: number, bytes: number): boolean {
    return address - this.offset >= 0 && address - this.offset + bytes <= this.size;
  }

  loadBinary(binary: ArrayBuffer, address: number): void {
    if (!this.withinBounds(address, binary.byteLength))
      throw new RangeError(`Unable to load binary at address ${address}: out of bounds`);

    new Uint8Array(this.buffer).set(new Uint8Array(binary), address - this.offset);
  }

  // Read operations
  load8(address: number): bigint {
    if (!this.withinBounds(address, 1)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getInt8(address - this.offset));
  }

  load16(address: number): bigint {
    if (!this.withinBounds(address, 2)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getInt16(address - this.offset, true));
  }

  load32(address: number): bigint {
    if (!this.withinBounds(address, 4)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getInt32(address - this.offset, true));
  }

  load64(address: number): bigint {
    if (!this.withinBounds(address, 8)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return this.view.getBigInt64(address - this.offset, true);
  }

  loadU8(address: number): bigint {
    if (!this.withinBounds(address, 1)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getUint8(address - this.offset));
  }

  loadU16(address: number): bigint {
    if (!this.withinBounds(address, 2)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getUint16(address - this.offset, true));
  }

  loadU32(address: number): bigint {
    if (!this.withinBounds(address, 4)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return BigInt(this.view.getUint32(address - this.offset, true));
  }

  loadU64(address: number): bigint {
    if (!this.withinBounds(address, 8)) {
      throw new Trap(Cause.LoadAccessFault, BigInt(address));
    }

    return this.view.getBigUint64(address - this.offset, true);
  }

  // Write operations
  store8(address: number, value: number) {
    if (!this.withinBounds(address, 1)) {
      throw new Trap(Cause.StoreAccessFault, BigInt(address));
    }

    this.view.setInt8(address - this.offset, value);
  }

  store16(address: number, value: number) {
    if (!this.withinBounds(address, 2)) {
      throw new Trap(Cause.StoreAccessFault, BigInt(address));
    }

    this.view.setInt16(address - this.offset, value, true);
  }

  store32(address: number, value: number) {
    if (!this.withinBounds(address, 4)) {
      throw new Trap(Cause.StoreAccessFault, BigInt(address));
    }

    this.view.setInt32(address - this.offset, value, true);
  }

  store64(address: number, value: bigint) {
    if (!this.withinBounds(address, 8)) {
      throw new Trap(Cause.StoreAccessFault, BigInt(address));
    }

    this.view.setBigUint64(address - this.offset, value, true);
  }
}
