<script lang="ts">
  import { hex } from "../lib/disassemble";
  import { heading, muted, panel } from "../../shared/styles";
  import type { SymbolEntry } from "../lib/symbols";

  type Props = {
    symbols: SymbolEntry[];
    ondisassembly: (name: string) => void;
    onmemory: (name: string) => void;
  };
  let { symbols, ondisassembly, onmemory }: Props = $props();

  const link = "cursor-pointer hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";
</script>

<!-- From xl up it takes whatever height the column has left, and never less than the capped height used below xl -->
<section class="{panel} xl:flex xl:min-h-64 xl:flex-1 xl:flex-col">
  <h2 class={heading}>symbols <span class={muted}>{symbols.length}</span></h2>
  <ul class="max-h-64 overflow-auto px-3 py-2 xl:max-h-none xl:min-h-0 xl:flex-1">
    {#each symbols as symbol (symbol.name)}
      <li class="flex gap-2">
        <button
          class="{link} flex min-w-0 flex-1 gap-2 text-left"
          onclick={() => ondisassembly(symbol.name)}
          title="Show in disassembly"
        >
          <span class={muted}>{hex(symbol.address, 8)}</span>
          <span class="truncate">{symbol.name}</span>
        </button>
        <button class="{link} {muted}" onclick={() => onmemory(symbol.name)} aria-label="Show {symbol.name} in memory">
          mem
        </button>
      </li>
    {:else}
      <li class={muted}>none in this file</li>
    {/each}
  </ul>
</section>
