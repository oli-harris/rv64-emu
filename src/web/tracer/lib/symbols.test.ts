import { expect, it } from "vitest";
import { sortSymbols, symbolize } from "./symbols";

it("resolves addresses to the nearest symbol at or below", () => {
  const symbols = sortSymbols(
    new Map([
      ["pass", 0x80000200n],
      ["_start", 0x80000000n],
      ["$x", 0x80000000n],
      ["crt.o", 0n],
    ])
  );

  expect(symbols.map(({ name }) => name)).toEqual(["_start", "pass"]);
  expect(symbolize(symbols, 0x80000000)).toBe("_start");
  expect(symbolize(symbols, 0x800001fc)).toBe("_start+0x1fc");
  expect(symbolize(symbols, 0x80000200)).toBe("pass");
  expect(symbolize(symbols, 0x7fffffff)).toBeUndefined();
  expect(symbolize(symbols, 0x90000000)).toBeUndefined();
});
