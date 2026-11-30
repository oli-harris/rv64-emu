<script lang="ts">
  import { untrack } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { changed, heading, input, muted, panel, scroller } from "../../lib/styles";
  import { hex } from "../lib/disassemble";
  import type { MemoryLine } from "../lib/types";

  // anchor: the address typed in the box; the listing starts a few lines before it so you can scroll back
  type Props = { lines: MemoryLine[]; anchor: number; address: string; onaddress: (address: string) => void };
  let { lines, anchor, address, onaddress }: Props = $props();
  let listing: HTMLElement;

  function snap() {
    const line = listing.querySelector<HTMLElement>(`[data-address="${hex(anchor, 8)}"]`);
    if (line) listing.scrollTop = line.offsetTop;
  }

  // Only when the address changes, not on every step, so your scroll position is kept while stepping.
  // $derived only notifies on a new value, unlike the props, which re-fire whenever the session rebuilds its view
  const target = $derived(anchor);
  $effect(() => {
    void target;
    void narrow.current; // line heights change with the 8 / 16 byte split
    untrack(snap);
  });

  // A 16-byte line is ~76 characters (613px). Split it into 8-byte halves where it doesn't fit: phones, and the
  // three-column xl layout until there is room beside a full-width disassembly and the registers (~1488px)
  const narrow = new MediaQuery("(max-width: 45rem), (min-width: 80rem) and (max-width: 90rem)");
  const shown = $derived(
    narrow.current
      ? lines.flatMap((line) =>
          [0, 8].map((offset) => ({
            address: hex(parseInt(line.address, 16) + offset, 8),
            bytes: line.bytes.slice(offset, offset + 8),
            text: line.text.slice(offset, offset + 8),
          }))
        )
      : lines
  );
</script>

<!-- lg: full width under the disassembly and registers; xl: back in source order as the middle column -->
<section class="{panel} lg:order-last lg:col-span-2 xl:order-none xl:col-span-1 xl:flex xl:min-h-0 xl:flex-col">
  <div class={heading}>
    <h2>memory</h2>
    <input
      class={input}
      value={address}
      oninput={(event) => onaddress(event.currentTarget.value)}
      onkeydown={(event) => event.key === "Enter" && snap()}
      placeholder="hex, symbol or register"
      aria-label="Memory address, symbol or register"
    />
  </div>
  <!-- Kept tight: the listing is whitespace-pre, so template whitespace would show -->
  <div class="{scroller} px-3 py-2 whitespace-pre" bind:this={listing}>
    {#each shown as line (line.address)}
      <div data-address={line.address}>
        <span class={muted}>{line.address}</span>{#each line.bytes as byte, column}{column === 8 ? "  " : " "}<span
            class={byte.changed ? changed : ""}>{byte.text}</span
          >{/each}{"  "}<span class={muted}>{line.text}</span>
      </div>
    {/each}
  </div>
</section>
