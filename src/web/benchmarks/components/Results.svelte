<script lang="ts">
  import { median, type BenchmarkResult } from "@bench/run";
  import { muted, panel } from "../../lib/styles";
  import { benchmarks } from "../run";

  type Props = {
    results: ReadonlyMap<string, BenchmarkResult>;
    current?: string; // name of the benchmark being run
  };
  let { results, current }: Props = $props();

  const ms = (value: number) => value.toFixed(2);
  // Million instructions per second: instructions per run over the median run time
  const mips = (result: BenchmarkResult) => (result.steps / median(result.repeats) / 1000).toFixed(1);
</script>

<section class={panel}>
  <div class="overflow-x-auto">
    <table class="w-full text-right whitespace-nowrap">
      <thead class={muted}>
        <tr class="border-b border-line">
          <th class="px-3 py-2 text-left font-normal">benchmark</th>
          <th class="px-3 py-2 font-normal">instructions</th>
          <th class="px-3 py-2 font-normal">median ms</th>
          <th class="px-3 py-2 font-normal">min – max ms</th>
          <th class="px-3 py-2 font-normal">runs</th>
          <th class="px-3 py-2 font-normal">MIPS</th>
          <th class="px-3 py-2 font-normal">setup ms</th>
        </tr>
      </thead>
      <tbody>
        {#each benchmarks as { name, url } (name)}
          {@const result = results.get(name)}
          <tr class="border-b border-line last:border-b-0 {current === name ? 'bg-line' : ''}">
            <td class="px-3 py-1.5 text-left">
              <a
                class="text-accent underline-offset-4 hover:underline"
                href="./tracer.html?{new URLSearchParams({ elf: url })}"
                title="Open in the tracer">{name}</a
              >
            </td>
            {#if result?.completed}
              <td class="px-3 py-1.5">{result.steps.toLocaleString()}</td>
              <td class="px-3 py-1.5">{ms(median(result.repeats))}</td>
              <td class="{muted} px-3 py-1.5">{ms(Math.min(...result.repeats))} – {ms(Math.max(...result.repeats))}</td>
              <td class="{muted} px-3 py-1.5">{result.repeats.length}</td>
              <td class="px-3 py-1.5 font-bold">{mips(result)}</td>
              <td class="{muted} px-3 py-1.5">{ms(result.init_ms)}</td>
            {:else if result}
              <td class="px-3 py-1.5 text-left text-danger" colspan="6">{result.message}</td>
            {:else}
              <td class="{muted} px-3 py-1.5 text-left" colspan="6">{current === name ? "running..." : "-"}</td>
            {/if}
          </tr>
        {:else}
          <tr><td class="px-3 py-6 text-left text-accent" colspan="7">no benchmarks found...</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
