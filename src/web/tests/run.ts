import { tests as files } from "virtual:riscv-binaries";
import { describeTestResult, testElf } from "@test/test";

export { unsupportedEnvs } from "@/run";

export type TestFile = { name: string; suite: string; env: string; url: string };
export type Result = { passed: boolean; message: string; ms: number };

// Every riscv-test binary as an object
export const tests: TestFile[] = files
  .map((file) => {
    const name = file
      .split("/")
      .pop()!
      .replace(/\.elf$/, "");
    const [suite, env] = name.split("-"); // rv64ui-p-add
    return { name, suite, env, url: import.meta.env.BASE_URL + file };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export function runTest(buffer: ArrayBuffer): Result {
  const start = performance.now();
  try {
    const result = testElf(buffer);

    return { passed: result === 1n, message: describeTestResult(result), ms: performance.now() - start };
  } catch (error) {
    // Timeouts, a missing tohost and emulator crashes all surface as thrown errors
    return {
      passed: false,
      message: error instanceof Error ? error.message : String(error),
      ms: performance.now() - start,
    };
  }
}

// Opens a test in the ELF tracer
export const tracerHref = (test: TestFile) => `./tracer.html?${new URLSearchParams({ elf: test.url })}`;

export const passedCount = (files: TestFile[], results: ReadonlyMap<string, Result>) =>
  files.filter((test) => results.get(test.name)?.passed === true).length;
