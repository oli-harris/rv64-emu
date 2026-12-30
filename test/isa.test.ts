import { readdirSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { unsupportedEnvs } from "@/run";
import { describeTestResult, testElf } from "./test";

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
    for (const name of elfs) {
      const env = name.split("-")[1]; // rv64ui-p-add

      it.skipIf(unsupportedEnvs.has(env))(name, () => {
        const result = testElf(readElfFile(dir + name));

        expect(result, `${name}: ${describeTestResult(result)}`).toBe(1n);
      });
    }
  });
}
