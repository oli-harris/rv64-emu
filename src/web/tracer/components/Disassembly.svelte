<script lang="ts">
  import { hex } from "../lib/disassemble";
  import { heading, input, muted, panel, scroller } from "../../shared/styles";
  import type { Row } from "../lib/types";

  type Props = {
    rows: Row[];
    pc: number;
    anchor: number; // the address the listing is centred on: the pc, or wherever the address box points
    address: string;
    breakpoints: Set<number>;
    onaddress: (address: string) => void;
    ontoggle: (address: number) => void;
  };
  let { rows, pc, anchor, address, breakpoints, onaddress, ontoggle }: Props = $props();

  let listing: HTMLElement;

  // Centre the anchor when it moves out of sight; a row already in view is left where it is
  $effect(() => {
    void rows[0]?.address; // the window moved, so the anchor's row did too
    const row = listing.querySelector<HTMLElement>(`[data-address="${anchor}"]`);
    if (!row) return;

    const above = row.offsetTop < listing.scrollTop;
    const below = row.offsetTop + row.offsetHeight > listing.scrollTop + listing.clientHeight;
    if (above || below) listing.scrollTop = row.offsetTop - listing.clientHeight / 2;
  });
</script>

<section class="{panel} xl:flex xl:min-h-0 xl:flex-col">
  <div class={heading}>
    <h2>disassembly</h2>
    <input
      class={input}
      value={address}
      oninput={(event) => onaddress(event.currentTarget.value)}
      placeholder="pc, hex or symbol"
      aria-label="Disassembly address, symbol or register"
    />
  </div>
  <div class="{scroller} py-1" bind:this={listing}>
    {#each rows as row (row.address)}
      {#if row.label !== undefined}
        <div class="px-3 pt-2 text-accent">{row.label}:</div>
      {/if}
      <!-- Only the mnemonic gets a fixed width; operands follow one space apart (the row's flex gap) -->
      <button
        class="flex w-max min-w-full cursor-pointer gap-[1ch] px-3 text-left whitespace-pre hover:bg-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent
          {row.address === pc ? 'bg-accent! text-bg **:text-bg!' : ''}"
        data-address={row.address}
        onclick={() => ontoggle(row.address)}
        aria-pressed={breakpoints.has(row.address)}
        aria-current={row.address === pc}
        title="Toggle breakpoint"
      >
        <span class="w-[1ch] shrink-0 text-danger">{breakpoints.has(row.address) ? "●" : ""}</span>
        <span class="{muted} shrink-0">{hex(row.address, 8)}</span>
        <span class="{muted} shrink-0">{row.instruction.word}</span>
        <span class="w-[8ch] shrink-0">{row.instruction.name}</span>
        {#each row.instruction.operands as [key, value] (key)}
          <span class="shrink-0"><span class={muted}>{key}=</span>{value}</span>
        {/each}
        {#if row.target !== undefined}
          <span class="shrink-0 text-accent">&lt;{row.target}&gt;</span>
        {/if}
      </button>
    {/each}
  </div>
</section>
