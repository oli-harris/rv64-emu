import { readdirSync } from "fs";
import { describe, expect, it } from "vitest";
import { readElfFile, runRiscVTest } from "./run";
import loadElf from "../src/loader/loadElf";

const testDir = "test/riscv/";
const testSuites = ["rv64ui", "rv64um"];

for (const suite of testSuites) {
  const dir = `${testDir}/${suite}/`;
  const elfs = readdirSync(dir);

  describe(suite, () => {
    it.each(elfs)("%s", (name) => {
      const elf = loadElf(readElfFile(dir + name));
      const result = runRiscVTest(elf, false);

      const trapped = (result & 1337n) === 1337n;
      const message = trapped ? `${name} hit an unhandled exception` : `${name} failed test case ${result >> 1n}`;

      expect(result, message).toBe(1n);
    });
  });
}
