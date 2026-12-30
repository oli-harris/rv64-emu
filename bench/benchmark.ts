import { chromium, firefox, webkit, type BrowserType } from "playwright";
import { build, preview } from "vite";
import { averageMips, median, type BenchmarkResult } from "./run";
import { arch, cpus, platform, release } from "node:os";
import { execSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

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
type SavedResults = { date: string; machine: Machine; node: string; results: BrowserResults[] };

function writeLine(line = "") {
  process.stdout.clearLine(0);
  process.stdout.cursorTo(0);
  process.stdout.write(line);
}

async function runBrowser(browserType: BrowserType, testPage: string): Promise<BrowserResults> {
  const browser = await browserType.launch();
  const browserName = (browserType.name().charAt(0).toUpperCase() + browserType.name().slice(1)).padEnd(8);
  const page = await browser.newPage();
  await page.goto(testPage);
  await page.waitForFunction(() => "bench" in window);

  const benchmarks = await page.evaluate(() => window.benchmarks);
  const totalBenchmarks = benchmarks.length;
  const results: Record<string, BenchmarkResult> = {};

  for (const [index, name] of benchmarks.entries()) {
    const dots = ".".repeat((index % 3) + 1);
    writeLine(`${browserName} (${index + 1}/${totalBenchmarks}) ${dots}`);

    results[name] = await page.evaluate((name) => window.bench(name), name);
  }
  writeLine();
  console.log(`${browserName} (${totalBenchmarks}/${totalBenchmarks})`);

  for (const [name, { completed, message }] of Object.entries(results)) {
    if (!completed) console.log(`  ${name} failed: ${message}`);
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

function loadPreviousResults(machine: Machine): SavedResults | null {
  mkdirSync("bench/results", { recursive: true });
  const files = readdirSync("bench/results").filter((file) => file.endsWith(".json"));

  for (const file of files.sort().reverse()) {
    const saved = JSON.parse(readFileSync(`bench/results/${file}`, "utf8")) as SavedResults;
    const { cpu, cores, platform, arch } = saved.machine;

    if (cpu === machine.cpu && cores === machine.cores && platform === machine.platform && arch === machine.arch) {
      return saved;
    }
  }

  return null;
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

function printTable(results: BrowserResults[], previousResults: BrowserResults[] | null) {
  const column = ({ browser, version }: BrowserResults) => `${browser} ${version}`;
  const mips = (result?: BenchmarkResult) =>
    result?.completed === true ? result.steps / median(result.repeats) / 1000 : undefined;

  const cell = (current?: number, previous?: number) => {
    if (current === undefined) return "✗";
    if (previous === undefined) return current.toFixed(1);

    const change = (current / previous - 1) * 100;
    return `${current.toFixed(1)} (${change < 0 ? "" : "+"}${change.toFixed(1)}%)`;
  };

  const row = (read: (browser: BrowserResults) => number | undefined) =>
    Object.fromEntries(
      results.map((current) => {
        const previous = previousResults?.find(({ browser }) => browser === current.browser);
        return [column(current), cell(read(current), previous && read(previous))];
      })
    );

  const table = Object.fromEntries(
    Object.keys(results[0]?.results ?? {}).map((name) => [name, row(({ results }) => mips(results[name]))])
  );
  table.average = row(({ mips }) => mips);

  console.log("\nMIPS (instructions / median run time)");
  console.table(table);
}

printMachine(machine);

const previousResults = loadPreviousResults(machine);
if (previousResults) console.log(`Last benchmark: ${previousResults.date} at ${previousResults.machine.commit}`);

const { server, url } = await startVite();
const results = await runTests(url).finally(() => server.close());
printTable(results, previousResults?.results ?? null);
saveResult(results, machine);
