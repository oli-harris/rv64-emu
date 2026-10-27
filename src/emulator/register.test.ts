import { beforeEach, describe, expect, it } from "vitest";
import Memory from "./memory";
import Hart from "./hart";

let memory = new Memory(1024, 0);
let hart = new Hart(memory);

const registerCount = 32;

beforeEach(() => {
  // Reset the hart and memory before each test
  memory = new Memory(1024, 0);
  hart = new Hart(memory);
});

describe("Register", () => {
  it(`initialises all ${registerCount} to zero`, () => {
    for (let i = 0; i < registerCount; i++) {
      expect(hart.register.get(i)).toBe(0n);
    }
  });

  it("get and set register works", () => {
    hart.register.set(1, 0x6f6c69n);
    expect(hart.register.get(1)).toBe(0x6f6c69n);
  });

  it("x0 is always zero", () => {
    hart.register.set(0, 0x6f6c69n);
    expect(hart.register.get(0)).toBe(0n);
  });

  it("independent of each other", () => {
    hart.register.set(1, 0x6f6c69n);

    for (let i = 0; i < registerCount; i++) {
      if (i !== 1) {
        expect(hart.register.get(i)).toBe(0n);
      }
    }

    hart.register.set(2, 0x4f6c69n);

    expect(hart.register.get(1)).toBe(0x6f6c69n);
    expect(hart.register.get(2)).toBe(0x4f6c69n);
  });

  it("register persists most recent value", () => {
    hart.register.set(1, 0x6f6c69n);
    expect(hart.register.get(1)).toBe(0x6f6c69n);
    hart.register.set(1, 0x4f6c69n);
    expect(hart.register.get(1)).toBe(0x4f6c69n);
  });

  it("wraps around on overflow", () => {
    hart.register.set(1, (1n << 64n) + 0x4f6c69n);
    expect(hart.register.get(1)).toBe(0x4f6c69n);
  });
});

describe("Register signed and unsigned", () => {
  it("get signed", () => {
    hart.register.set(1, -1n);
    expect(hart.register.getSigned(1)).toBe(-1n);
  });

  it("get unsigned", () => {
    hart.register.set(1, -1n);
    expect(hart.register.get(1)).toBe(0xffffffffffffffffn);
  });

  it("get lower 32-bit unsigned", () => {
    hart.register.set(1, 0x1234567890abcdefn);
    hart.register.set(2, 0x80000000n);
    expect(hart.register.getLower32(1)).toBe(0x90abcdefn);
    expect(hart.register.getLower32(2)).toBe(0x80000000n);
  });

  it("get lower 32-bit signed", () => {
    hart.register.set(1, 0x1234567890abcdefn);
    hart.register.set(2, 0x80000000n);
    expect(hart.register.getLower32Signed(1)).toBe(-1867788817n);
    expect(hart.register.getLower32Signed(2)).toBe(-2147483648n);
  });
});
