<script lang="ts">
  import { scale } from "svelte/transition";
  import { muted } from "../../shared/styles";
  import { tracerHref, type Result, type TestFile } from "../run";

  type Props = {
    test: TestFile;
    label: string;
    result?: Result;
    running: boolean; // this is the test being run right now
  };
  let { test, label, result, running }: Props = $props();

  const pop = matchMedia("(prefers-reduced-motion: reduce)").matches ? { duration: 0 } : { start: 0.2, duration: 220 };
</script>

<li>
  <a
    href={tracerHref(test)}
    class={[
      "flex items-center gap-2 border px-2 py-1 transition-colors duration-300 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none",
      running ? "border-accent motion-safe:animate-pulse" : "border-line",
      result && (result.passed ? "bg-ok/10" : "bg-danger/10"),
      !result && !running && muted,
    ]}
    title="{result ? `${result.message} in ${result.ms.toFixed(1)} ms` : 'Not run yet'}, click to open in the tracer"
  >
    {#if !result}
      <span class="w-[1ch]" aria-label="pending">·</span>
    {:else if result.passed}
      <span class="w-[1ch] text-ok" aria-label="passed" in:scale={pop}>✓</span>
    {:else}
      <span class="w-[1ch] text-danger" aria-label="failed" in:scale={pop}>✗</span>
    {/if}
    <span class="truncate">{label}</span>
  </a>
</li>
