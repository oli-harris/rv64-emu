<script lang="ts">
  // A terminal-style status line: "> text ▌". Layout classes come from the page's header
  let { text, class: className = "" }: { text: string; class?: string } = $props();
</script>

<span class="flex items-center gap-2 {className}" role="status">
  <span class="text-accent" aria-hidden="true">&gt;</span>
  {text}
  <span class="inline-block h-[1em] w-[0.6em] bg-accent motion-safe:animate-pulse" aria-hidden="true"></span>
</span>
