<script lang="ts">
  import { changed, heading, panel } from "../../shared/styles";
  import type { Value } from "../lib/types";

  let { items }: { items: Value[] } = $props();
</script>

<section class={panel}>
  <h2 class={heading}>csrs</h2>
  <dl class="grid grid-cols-1 gap-x-6 px-3 py-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
    {#each items as item (item.name)}
      <div class="flex gap-2 whitespace-pre">
        <dt class="w-16 shrink-0">{item.name}</dt>
        <dd class={item.changed ? changed : ""} title={item.symbol}>{item.value}</dd>
      </div>
    {/each}
  </dl>
</section>
