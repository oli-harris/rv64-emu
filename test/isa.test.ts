import { readdirSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { describeResult, runRiscVTest } from "./run";
import loadElf from "../src/loader/loadElf";

const testDir = "test/riscv/";
const testSuites = ["rv64ui", "rv64um"];

function readElfFile(fileName: string): ArrayBuffer {
  const fileBuffer = readFileSync(fileName);
  return fileBuffer.buffer.slice(fileBuffer.byteOffset, fileBuffer.byteOffset + fileBuffer.byteLength);
}

for (const suite of testSuites) {
  const dir = `${testDir}/${suite}/`;
  const elfs = readdirSync(dir);

  describe(suite, () => {
    it.each(elfs)("%s", (name) => {
      const elf = loadElf(readElfFile(dir + name));
      const result = runRiscVTest(elf, false);

      expect(result, `${name}: ${describeResult(result)}`).toBe(1n);
    });
  });
}
