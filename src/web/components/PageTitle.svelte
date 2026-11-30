<script lang="ts">
  // The page title, linking home. ~/ expands to /home/rv64/ once hovered for 100 ms, so sweeping the cursor past
  // doesn't make the header jump. Widths are in ch, exact in the monospace font
  import { muted } from "../lib/styles";

  let { title }: { title: string } = $props();

  const swap =
    "inline-block overflow-hidden whitespace-nowrap align-bottom transition-[max-width] duration-0 group-hover:delay-200 group-focus-visible:delay-200";
</script>

<h1 class="font-bold text-accent">
  <a class="group inline-block py-1 pr-2" href="./" title="Home"
    ><span class="{muted} {swap} max-w-[2ch] group-hover:max-w-0 group-focus-visible:max-w-0">~/</span><span
      class="{muted} {swap} max-w-0 underline underline-offset-2 group-hover:max-w-[11ch] group-focus-visible:max-w-[11ch]"
      aria-hidden="true">/home/rv64/</span
    >{title}</a
  >
</h1>
