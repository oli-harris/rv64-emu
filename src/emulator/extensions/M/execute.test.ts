import { expect, it } from "vitest";
import Hart from "@/emulator/hart";
import Memory from "@/emulator/memory";

it("MULW sign-extends its 32-bit result", () => {
  const hart = new Hart(new Memory(1024));
  hart.memory.store32(0, 0b0000001_00010_00001_000_00011_0111011); // mulw x3, x1, x2
  hart.register.set(1, 0x7fffffffn);
  hart.register.set(2, 2n);
  hart.step();

  expect(hart.register.get(3)).toBe(0xfffffffffffffffen);
});
