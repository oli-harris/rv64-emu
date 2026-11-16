<script lang="ts">
  import { changed, heading, input, muted, panel, scroller } from "../../shared/styles";
  import type { MemoryLine } from "../lib/types";

  type Props = { lines: MemoryLine[]; address: string; onaddress: (address: string) => void };
  let { lines, address, onaddress }: Props = $props();
</script>

<section class="{panel} lg:col-span-2 xl:col-span-1 xl:flex xl:min-h-0 xl:flex-col">
  <div class={heading}>
    <h2>memory</h2>
    <input
      class={input}
      value={address}
      oninput={(event) => onaddress(event.currentTarget.value)}
      placeholder="hex, symbol or register"
      aria-label="Memory address, symbol or register"
    />
  </div>
  <!-- Kept tight: the listing is whitespace-pre, so template whitespace would show -->
  <div class="{scroller} px-3 py-2 whitespace-pre">
    {#each lines as line (line.address)}
      <div>
        <span class={muted}>{line.address}</span>{#each line.bytes as byte, column}{column === 8 ? "  " : " "}<span
            class={byte.changed ? changed : ""}>{byte.text}</span
          >{/each}{"  "}<span class={muted}>{line.text}</span>
      </div>
    {/each}
  </div>
</section>
