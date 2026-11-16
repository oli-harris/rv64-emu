<script lang="ts">
  import { SvelteMap } from "svelte/reactivity";
  import { scale } from "svelte/transition";
  import Prompt from "../shared/Prompt.svelte";
  import { button, heading, muted, panel } from "../shared/styles";
  import ThemeToggle from "../shared/ThemeToggle.svelte";
  import { runTest, tests, tracerHref, unsupportedEnvs, type Result, type TestFile } from "./run";

  const ENV_NAMES: Record<string, string> = { p: "physical memory", v: "virtual memory" };
  // Groups that cannot pass yet start collapsed
  const COLLAPSED_ENVS = unsupportedEnvs;
  // Native <details> with the default marker hidden; named groups so a chevron follows its own section, not an outer one
  const summary =
    "cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent";
  const turn = "inline-block transition-transform motion-reduce:transition-none";
  const sectionChevron = `${turn} group-open/section:rotate-90`;
  const envChevron = `${turn} group-open/env:rotate-90`;
  const pop = matchMedia("(prefers-reduced-motion: reduce)").matches ? { duration: 0 } : { start: 0.2, duration: 220 };

  const results = new SvelteMap<string, Result>();
  let running = $state(false);
  let current = $state<string>();

  // suite -> env -> tests, in name order
  const suites = Map.groupBy(tests, (test) => test.suite);
  const envsOf = (files: TestFile[]) => Map.groupBy(files, (test) => test.env);

  const passed = (files: TestFile[]) => files.filter((test) => results.get(test.name)?.passed).length;
  const failures = $derived(tests.filter((test) => results.get(test.name)?.passed === false));
  // Emulation time only, so pacing the run to the frame rate does not inflate it
  const elapsed = $derived([...results.values()].reduce((total, result) => total + result.ms, 0));

  const status = $derived.by(() => {
    if (running) return `running ${current ?? "..."} (${results.size + 1}/${tests.length})`;
    if (results.size === 0) return `${tests.length} tests ready, press run`;
    return `${passed(tests)}/${tests.length} passed in ${(elapsed / 1000).toFixed(2)}s`;
  });

  // One test per frame so the grid visibly fills in; this also keeps the main thread responsive.
  // Expanded groups go first, so the visible grid fills without stalling on collapsed ones
  async function runAll() {
    running = true;
    results.clear();
    const order = tests.toSorted((a, b) => Number(COLLAPSED_ENVS.has(a.env)) - Number(COLLAPSED_ENVS.has(b.env)));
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

<header class="sticky top-0 z-10 border-b border-line bg-bg">
  <div class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_auto_1fr]">
    <h1 class="font-bold text-accent"><a class="{muted} hover:text-accent" href="./" title="Home">~/</a>compliance</h1>
    <Prompt text={status} class="order-3 col-span-2 md:order-2 md:col-span-1" />
    <div class="order-2 flex justify-end gap-3 md:order-3">
      <button class="{button} min-w-16 bg-accent text-bg hover:opacity-80" onclick={runAll} disabled={running}>
        {results.size && !running ? "rerun" : "run"}
      </button>
      <ThemeToggle />
    </div>
  </div>
  <div
    class="h-0.5 bg-accent transition-[width] duration-150 motion-reduce:transition-none"
    style:width="{(results.size / Math.max(tests.length, 1)) * 100}%"
    aria-hidden="true"
  ></div>
</header>

<main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
  {#if tests.length === 0}
    <div class="{panel} p-6">
      <p class="text-accent">no tests found...</p>
      <p class="mt-2"><span class={muted}>&gt;</span> run scripts/build_tests.sh to populate test/riscv/</p>
    </div>
  {/if}

  {#each suites as [suite, files] (suite)}
    <details class="{panel} group/section" open>
      <summary class="{heading} {summary}">
        <span class={sectionChevron} aria-hidden="true">▸</span>
        <h2>{suite}</h2>
        <span class={muted}>{passed(files)}/{files.length}</span>
      </summary>
      <div class="flex flex-col gap-4 p-3">
        {#each envsOf(files) as [env, envFiles] (env)}
          <details class="group/env" open={!COLLAPSED_ENVS.has(env)}>
            <summary class="mb-2 flex items-center gap-2 {summary}">
              <span class={envChevron} aria-hidden="true">▸</span>
              <h3>
                {env}
                <span class={muted}>· {ENV_NAMES[env] ?? "environment"} · {passed(envFiles)}/{envFiles.length}</span>
              </h3>
            </summary>
            <ul class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-1">
              {#each envFiles as test (test.name)}
                {@const result = results.get(test.name)}
                {@const pass = result?.passed}
                <li>
                  <a
                    href={tracerHref(test)}
                    class={[
                      "flex items-center gap-2 border px-2 py-1 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent transition-colors duration-300 motion-reduce:transition-none",
                      current === test.name ? "border-accent motion-safe:animate-pulse" : "border-line",
                      result && (pass ? "bg-ok/10" : "bg-danger/10"),
                      !result && current !== test.name && muted,
                    ]}
                    title="{result
                      ? `${result.message} in ${result.ms.toFixed(1)} ms`
                      : 'Not run yet'}, click to open in the tracer"
                  >
                    {#if !result}
                      <span class="w-[1ch]" aria-label="pending">·</span>
                    {:else if pass}
                      <span class="w-[1ch] text-ok" aria-label="passed" in:scale={pop}>✓</span>
                    {:else}
                      <span class="w-[1ch] text-danger" aria-label="failed" in:scale={pop}>✗</span>
                    {/if}
                    <span class="truncate">{test.name.slice(suite.length + env.length + 2)}</span>
                  </a>
                </li>
              {/each}
            </ul>
          </details>
        {/each}
      </div>
    </details>
  {/each}

  {#if failures.length}
    <details class="{panel} group/section">
      <summary class="{heading} {summary} text-danger">
        <span class={sectionChevron} aria-hidden="true">▸</span>
        <h2>failures</h2>
        <span class={muted}>{failures.length}</span>
      </summary>
      <ul class="p-3">
        {#each failures as test (test.name)}
          <li>
            <span class="text-danger">✗</span>
            <a class="underline-offset-4 hover:text-accent hover:underline" href={tracerHref(test)}>{test.name}</a>
            <span class={muted}>— {results.get(test.name)!.message}</span>
          </li>
        {/each}
      </ul>
    </details>
  {/if}
</main>
