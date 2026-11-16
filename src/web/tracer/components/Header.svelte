<script lang="ts">
  import { button, input, muted } from "../../shared/styles";

  type Props = {
    loaded: boolean;
    running: boolean;
    status: string;
    fileName: string;
    info: [key: string, value: string][];
    onopen: (file: File) => void;
    onstep: () => void;
    onover: () => void;
    onout: () => void;
    ontest?: () => void; // only for programs detected as riscv-tests
    onrun: () => void;
    onreset: () => void;
    onbreak: (address: string) => void;
  };
  let { loaded, running, status, fileName, info, onopen, onstep, onover, onout, ontest, onrun, onreset, onbreak }: Props =
    $props();

  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
  let fileInput: HTMLInputElement;
  let breakpoint = $state("");
  let dark = $state(document.documentElement.classList.contains("dark"));

  function open(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (file) onopen(file);
  }

  // Chords with the platform modifier work anywhere; bare keys are ignored while typing so the break box still takes text
  function onkeydown(event: KeyboardEvent) {
    if (event.altKey || event.isComposing) return;
    const target = event.target instanceof Element ? event.target : null;
    const typing = target?.closest("input, textarea, select") !== null;
    const { key, shiftKey } = event;
    let action: (() => void) | undefined;

    if (event.metaKey || event.ctrlKey) {
      if (key === "o" && !shiftKey) action = () => fileInput.click();
      else if (key === "Enter" && loaded) action = shiftKey ? onout : onrun;
    } else if (!typing && loaded) {
      // A focused button keeps Enter for itself
      if (key === "Enter" && target?.closest("button") === null) action = shiftKey ? onover : onstep;
      else if (key === "t") action = ontest;
      else if (key === "r") action = onreset;
    }

    if (!action) return;
    event.preventDefault();
    action();
  }

  function submitBreakpoint(event: SubmitEvent) {
    event.preventDefault();
    onbreak(breakpoint);
    breakpoint = "";
  }

  function toggleTheme() {
    dark = !dark;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }
</script>

<svelte:window {onkeydown} />

<!-- Two rows of left / middle / right; below lg the cells stack, with the theme toggle kept beside the title -->
<header
  class="sticky top-0 z-10 grid grid-cols-2 items-center gap-x-4 gap-y-4 border-b border-line bg-bg px-4 py-3 lg:grid-cols-[1fr_auto_1fr]"
>
  <div class="flex items-center gap-3">
    <h1 class="font-bold text-accent"><span class={muted}>~/</span>elf-tracer</h1>
    <label
      class="{button} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
      title="Open an ELF file ({mod}O)"
    >
      open elf
      <input type="file" class="sr-only" bind:this={fileInput} onchange={open} />
    </label>
  </div>

  <div class="order-3 col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 lg:order-2 lg:col-span-1 lg:justify-center">
    <button class={button} onclick={onstep} disabled={!loaded} title="Execute one instruction (Enter)">
      step
    </button>
    <button class={button} onclick={onover} disabled={!loaded} title="Step, running any call to its return (Shift+Enter)">
      over
    </button>
    <button class={button} onclick={onout} disabled={!loaded} title="Run until the current function returns ({mod}Shift+Enter)">
      out
    </button>
    {#if ontest}
      <button class={button} onclick={ontest} title="Run to the end of the current test case (T)">test</button>
    {/if}
    <button class="{button} min-w-16 bg-accent text-bg hover:opacity-80" onclick={onrun} disabled={!loaded} title="{running ? 'Pause' : 'Run'} ({mod}Enter)">
      {running ? "pause" : "run"}
    </button>
    <button class={button} onclick={onreset} disabled={!loaded} title="Reload the program from the start (R)">
      reset
    </button>

    <form class="flex items-center gap-2" onsubmit={submitBreakpoint}>
      <input
        class={input}
        bind:value={breakpoint}
        placeholder="hex or symbol"
        aria-label="Breakpoint address or symbol"
        disabled={!loaded}
      />
      <button class={button} disabled={!loaded}>break</button>
    </form>
  </div>

  <button
    class="{button} order-2 justify-self-end lg:order-3"
    onclick={toggleTheme}
    aria-label="Switch to {dark ? 'light' : 'dark'} theme"
  >
    {dark ? "light" : "dark"}
  </button>

  <!-- Second row spans the grid: the status is centred on the page itself, so the pc and its symbol get the room either side -->
  <div
    class="relative order-4 col-span-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 h-6 lg:col-span-3 lg:flex-nowrap"
  >
    <span class="w-full truncate lg:w-auto lg:max-w-[calc(50%-9rem)]">
      {#if loaded}<span class={muted}>{ontest ? 'test=' : 'file='}</span>{fileName}{/if}
    </span>

    <span class="flex w-full items-center gap-2 lg:absolute lg:left-1/2 lg:w-auto lg:-translate-x-1/2" role="status">
      <span class="text-accent" aria-hidden="true">&gt;</span>
      {status}
      <span class="inline-block h-[1em] w-[0.6em] bg-accent motion-safe:animate-pulse" aria-hidden="true"></span>
    </span>

    <!-- The first entry (the pc and its symbol) gives way if space still runs out -->
    <div class="flex w-full min-w-0 flex-wrap gap-x-4 gap-y-1 lg:w-auto lg:max-w-[calc(50%-9rem)] lg:flex-nowrap">
      {#each info as [key, value] (key)}
        <span class="whitespace-nowrap first:truncate"><span class={muted}>{key}=</span>{value}</span>
      {/each}
    </div>
  </div>
</header>
