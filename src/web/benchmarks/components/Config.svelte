<script lang="ts">
  // The benchmark config: an editor when advanced is on, and always a one-line summary
  import { defaultConfig, type BenchmarkConfig } from "@bench/run";
  import { formatBytes } from "../../lib/format";
  import { button, heading, input, muted, panel } from "../../lib/styles";
  import { keys, show, type ConfigErrors } from "../config";

  type Props = { config: BenchmarkConfig; errors: ConfigErrors; running: boolean; advanced: boolean };
  let { config = $bindable(), errors, running, advanced }: Props = $props();
</script>

{#if advanced}
  <section class={panel}>
    <div class="{heading} justify-between">
      <h2>config</h2>
      <button class={button} onclick={() => (config = { ...defaultConfig })} disabled={running}>reset</button>
    </div>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3 p-3">
      {#each keys as key (key)}
        <label class="flex flex-col gap-1">
          <span class={muted}
            >{key}{#if key === "memorySize" && !errors.memorySize}&nbsp;({formatBytes(config.memorySize)}){/if}</span
          >
          <input
            type="number"
            class="{input} w-full {errors[key] ? 'border-danger' : ''}"
            bind:value={config[key]}
            disabled={running}
            aria-invalid={errors[key] !== undefined}
            aria-describedby="{key}-error"
          />
          <span id="{key}-error" class="text-xs text-danger">{errors[key] ?? ""}</span>
        </label>
      {/each}
    </div>
  </section>
{/if}

<p class="{muted} text-center text-xs">
  {#each keys as key, index (key)}{index ? " · " : ""}{key}=<span class={errors[key] ? "text-danger" : "text-fg"}
      >{errors[key] ? "?" : show(key, config[key])}</span
    >{/each}
</p>
