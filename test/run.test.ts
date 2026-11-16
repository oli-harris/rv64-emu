import { describe, expect, it } from "vitest";
import { describeResult } from "./run";

describe("describeResult", () => {
  it("reads the riscv-tests tohost encoding", () => {
    expect(describeResult(1n)).toBe("Passed");
    expect(describeResult((7n << 1n) | 1n)).toBe("Failed test case 7");
    expect(describeResult(1337n)).toBe("Hit an unhandled exception");
  });
});
