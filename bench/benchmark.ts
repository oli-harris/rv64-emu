import { chromium, firefox, webkit, type BrowserType } from "playwright";
import { build, preview } from "vite";
import { averageMips, median, type BenchmarkResult } from "./run";
import { arch, cpus, platform, release } from "node:os";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const browsers = [chromium, firefox, webkit];
const machine = {
  cpu: cpus()[0]?.model,
  cores: cpus().length,
  platform: platform(),
  release: release(),
  arch: arch(),
  commit: execSync("git rev-parse --short HEAD").toString().trim(),
};

type BrowserResults = { browser: string; version: string; mips: number; results: Record<string, BenchmarkResult> };
type Machine = typeof machine;

async function runBrowser(browserType: BrowserType, testPage: string): Promise<BrowserResults> {
  const browser = await browserType.launch();
  const page = await browser.newPage();
  await page.goto(testPage);
  await page.waitForFunction(() => "bench" in window);

  const benchmarks = await page.evaluate(() => window.benchmarks);
  const results: Record<string, BenchmarkResult> = {};

  for (const name of benchmarks) {
    const result = await page.evaluate((name) => window.bench(name), name);

    results[name] = result;
    console.log(
      `  ${browserType.name().padEnd(8)} ${name.padEnd(10)} ${result.completed ? "done" : `failed: ${result.message}`}`
    );
  }

  const version = browser.version();
  await browser.close();
  return { browser: browserType.name(), version, mips: averageMips(Object.values(results)), results };
}

async function runTests(testPage: string) {
  const results: BrowserResults[] = [];
  for (const browser of browsers) {
    const result = await runBrowser(browser, testPage);
    results.push(result);
  }

  return results;
}

function saveResult(results: BrowserResults[], machine: Machine) {
  const date = new Date().toISOString();

  const file = `bench/results/${date.replaceAll(":", "-")}.json`;

  mkdirSync("bench/results", { recursive: true });
  writeFileSync(file, JSON.stringify({ date, machine, node: process.version, results }, null, 2));
  console.log(`saved ${file}`);
}

function printMachine(machine: Machine) {
  console.log(
    `Running benchmarks on ${machine.cpu} (${machine.cores} cores, ${machine.platform} ${machine.arch}) at ${machine.commit}`
  );
}

async function startVite() {
  await build({ logLevel: "warn" });
  const server = await preview();
  return { server, url: new URL("benchmark.html", server.resolvedUrls!.local[0]).href };
}

function printTable(results: BrowserResults[]) {
  const mips = (result: BenchmarkResult) =>
    result.completed ? +(result.steps / median(result.repeats) / 1000).toFixed(1) : "✗";
  const column = ({ browser, version }: BrowserResults) => `${browser} ${version}`;

  const table = Object.fromEntries(
    Object.keys(results[0]?.results ?? {}).map((name) => [
      name,
      Object.fromEntries(results.map((browser) => [column(browser), mips(browser.results[name])])),
    ])
  );
  table.average = Object.fromEntries(results.map((browser) => [column(browser), +browser.mips.toFixed(1)]));

  console.log("\nMIPS (instructions / median run time)");
  console.table(table);
}

printMachine(machine);
const { server, url } = await startVite();
const results = await runTests(url).finally(() => server.close());
printTable(results);
saveResult(results, machine);
