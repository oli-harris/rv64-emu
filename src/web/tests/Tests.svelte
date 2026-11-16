<script lang="ts">
  import { SvelteMap } from "svelte/reactivity";
  import { muted, panel } from "../shared/styles";
  import Failures from "./components/Failures.svelte";
  import Header from "./components/Header.svelte";
  import Suite from "./components/Suite.svelte";
  import { passedCount, runTest, tests, unsupportedEnvs, type Result } from "./run";

  const results = new SvelteMap<string, Result>();
  let running = $state(false);
  let current = $state<string>();

  const suites = Map.groupBy(tests, (test) => test.suite);
  const failures = $derived(
    tests.flatMap((test) => {
      const result = results.get(test.name);
      return result && !result.passed ? [{ test, result }] : [];
    }),
  );
  // Emulation time only, so pacing the run to the frame rate does not inflate it
  const elapsed = $derived([...results.values()].reduce((total, result) => total + result.ms, 0));

  const status = $derived.by(() => {
    if (running) return `running ${current ?? "..."} (${results.size + 1}/${tests.length})`;
    if (results.size === 0) return `${tests.length} tests ready, press run`;
    return `${passedCount(tests, results)}/${tests.length} passed in ${(elapsed / 1000).toFixed(2)}s`;
  });

  // One test per frame so the grid visibly fills in; this also keeps the main thread responsive.
  // Collapsed (unsupported) groups go last, so the visible grid fills without stalling on hidden ones
  async function runAll() {
    running = true;
    results.clear();
    const order = tests.toSorted((a, b) => Number(unsupportedEnvs.has(a.env)) - Number(unsupportedEnvs.has(b.env)));
    const buffers = await Promise.all(order.map((test) => fetch(test.url).then((response) => response.arrayBuffer())));
    for (const [index, test] of order.entries()) {
      current = test.name;
      await new Promise(requestAnimationFrame);
      results.set(test.name, runTest(buffers[index]));
    }
    current = undefined;
    running = false;
  }
</script>

<Header
  {status}
  {running}
  hasRun={results.size > 0}
  progress={results.size / Math.max(tests.length, 1)}
  onrun={runAll}
/>

<main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
  {#if tests.length === 0}
    <div class="{panel} p-6">
      <p class="text-accent">no tests found...</p>
      <p class="mt-2"><span class={muted}>&gt;</span> run scripts/build_tests.sh to populate test/riscv/</p>
    </div>
  {/if}

  {#each suites as [suite, files] (suite)}
    <Suite {suite} {files} {results} {current} />
  {/each}

  {#if failures.length}
    <Failures {failures} />
  {/if}
</main>
