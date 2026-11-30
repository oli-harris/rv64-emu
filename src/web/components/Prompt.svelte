<script lang="ts">
  // A terminal-style status line: "> text ▌". Layout classes come from the page's header.
  // children: rich content after the text, e.g. links, which a plain string can't hold
  import type { Snippet } from "svelte";

  type Props = { text: string; class?: string; children?: Snippet };
  let { text, class: className = "", children }: Props = $props();
</script>

<span class="flex items-center gap-2 {className}" role="status">
  <span class="text-accent" aria-hidden="true">&gt;</span>
  {text}
  {@render children?.()}
  <span class="inline-block h-[1em] w-[0.6em] bg-accent motion-safe:animate-pulse" aria-hidden="true"></span>
</span>
