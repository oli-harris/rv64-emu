import { expect, it } from "vitest";
import { formatBytes } from "./format";

it("formats byte counts in binary units", () => {
  expect([4096, 1 << 20, 1536 * 1024, 1 << 28, 3 * 2 ** 30].map(formatBytes)).toEqual([
    "4 kB",
    "1 MB",
    "1.5 MB",
    "256 MB",
    "3 GB",
  ]);
});
