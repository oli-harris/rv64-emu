<script lang="ts">
  import { averageMips, defaultConfig, type BenchmarkResult } from "@bench/run";
  import { SvelteMap } from "svelte/reactivity";
  import RunHeader from "../components/RunHeader.svelte";
  import { button, muted } from "../lib/styles";
  import Config from "./components/Config.svelte";
  import Results from "./components/Results.svelte";
  import { validate } from "./config";
  import { bench, benchmarks } from "./run";

  const results = new SvelteMap<string, BenchmarkResult>();
  let running = $state(false);
  let current = $state<string>();
  let config = $state({ ...defaultConfig });
  let advanced = $state(false);

  const errors = $derived(validate(config));
  const invalid = $derived(Object.keys(errors).length > 0);

  const completed = $derived([...results.values()].filter((result) => result.completed));
  const status = $derived.by(() => {
    if (invalid && !running) return "invalid config, fix the highlighted values";
    if (running) return `running ${current ?? "..."} (${results.size + 1}/${benchmarks.length})`;
    if (results.size === 0) return `${benchmarks.length} benchmarks ready, press run`;
    const average = completed.length ? `, ${averageMips(completed).toFixed(1)} MIPS average` : "";
    return `${completed.length}/${benchmarks.length} completed${average}`;
  });

  // One at a time, so each row fills in as it finishes; they run in the worker, so the page stays responsive
  async function runAll() {
    running = true;
    results.clear();
    for (const { name } of benchmarks) {
      current = name;
      results.set(name, await bench(name, $state.snapshot(config)).catch((error: Error) => failed(error)));
    }
    current = undefined;
    running = false;
  }

  // A fetch or ELF load failure, shown in the row like a failed run
  const failed = (error: Error): BenchmarkResult => ({
    completed: false,
    message: error.message,
    init_ms: 0,
    repeats: [],
    total_ms: 0,
    steps: 0,
  });
</script>

<!-- Full-height column, so the footer sits at the bottom of the window on short pages -->
<div class="flex min-h-dvh flex-col">
  <RunHeader
    title="benchmarks"
    {status}
    {running}
    hasRun={results.size > 0}
    progress={results.size / Math.max(benchmarks.length, 1)}
    disabled={invalid}
    onrun={runAll}
  >
    {#snippet actions()}
      <button
        class={button}
        onclick={() => (advanced = !advanced)}
        aria-pressed={advanced}
        title="Edit the benchmark config"
      >
        advanced
      </button>
    {/snippet}
  </RunHeader>

  <main class="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
    <Results {results} {current} />
    <Config bind:config {errors} {running} {advanced} />
  </main>

  <footer class="{muted} mx-auto mt-auto mb-2 w-full max-w-6xl border-t border-line px-4 py-2 text-center text-xs">
    Disclaimer: these figures depend on your browser, machine and whatever else it is running. They are not the
    controlled measurements reported in the project.
  </footer>
</div>
