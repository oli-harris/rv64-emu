import { readdirSync } from "fs";
import { describe, expect, it } from "vitest";
import { readElfFile, runRiscVTest } from "./run";
import loadElf from "../src/loader/loadElf";

const testDir = "test/riscv/rv64ui/";
const testElfs = readdirSync(testDir).filter((file) => file.endsWith(".elf"));

describe("rv64ui", () => {
  it.each(testElfs)("%s", (name) => {
    const elf = loadElf(readElfFile(testDir + name));
    const result = runRiscVTest(elf, false);
    expect(result, `${name} failed test case ${result >> 1n}`).toBe(1n);
  });
});
