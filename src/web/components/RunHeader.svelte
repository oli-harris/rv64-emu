<script lang="ts">
  // The header of the pages that run a batch of programs: title, status prompt, run button and a progress bar
  import PageTitle from "./PageTitle.svelte";
  import type { Snippet } from "svelte";
  import Prompt from "./Prompt.svelte";
  import { button } from "../lib/styles";
  import ThemeToggle from "./ThemeToggle.svelte";

  type Props = {
    title: string;
    status: string;
    running: boolean;
    hasRun: boolean;
    progress: number; // 0 to 1
    disabled?: boolean;
    actions?: Snippet; // extra buttons before run, e.g. a settings toggle
    onrun: () => void;
  };
  let { title, status, running, hasRun, progress, disabled = false, actions, onrun }: Props = $props();
</script>

<header class="sticky top-0 z-10 border-b border-line bg-bg">
  <div class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_auto_1fr]">
    <PageTitle {title} />
    <Prompt text={status} class="order-3 col-span-2 md:order-2 md:col-span-1" />
    <div class="order-2 flex justify-end gap-3 md:order-3">
      {@render actions?.()}
      <button
        class="{button} min-w-16 bg-accent text-bg hover:opacity-80"
        onclick={onrun}
        disabled={running || disabled}
      >
        {hasRun && !running ? "rerun" : "run"}
      </button>
      <ThemeToggle />
    </div>
  </div>
  <div
    class="h-0.5 bg-accent transition-[width] duration-150 motion-reduce:transition-none"
    style:width="{progress * 100}%"
    aria-hidden="true"
  ></div>
</header>
