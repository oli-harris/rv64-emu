<script lang="ts">
  import PageTitle from "../../components/PageTitle.svelte";
  import { button, input, muted } from "../../lib/styles";
  import Dropdown, { type DropdownGroup } from "../../components/Dropdown.svelte";
  import Prompt from "../../components/Prompt.svelte";
  import ThemeToggle from "../../components/ThemeToggle.svelte";
  import { benchmarks } from "../../benchmarks/run";
  import { tests } from "../../tests/run";

  type Props = {
    loaded: boolean;
    running: boolean;
    status: string;
    fileName: string;
    kind: string;
    info: [key: string, value: string][];
    onopen: (file: File) => void;
    onopenurl: (url: string) => void;
    onstep: () => void;
    onover: () => void;
    onout: () => void;
    ontest?: () => void; // only for programs detected as riscv-tests
    onrun: () => void;
    onreset: () => void;
    onbreak: (address: string) => void;
  };
  let {
    loaded,
    running,
    status,
    fileName,
    kind,
    info,
    onopen,
    onopenurl,
    onstep,
    onover,
    onout,
    ontest,
    onrun,
    onreset,
    onbreak,
  }: Props = $props();

  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
  let fileInput: HTMLInputElement;
  let breakpoint = $state("");
  const loadGroups: DropdownGroup[] = [
    { items: [{ label: "local elf…", action: () => fileInput.click() }] },
    {
      label: "benchmarks",
      items: benchmarks.map((bench) => ({ label: bench.name, action: () => onopenurl(bench.url) })),
    },
    ...Array.from(Map.groupBy(tests, (test) => test.suite)).map(([suite, files]) => ({
      label: suite,
      items: files.map((test) => ({ label: test.name, action: () => onopenurl(test.url) })),
    })),
  ];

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
</script>

<svelte:window {onkeydown} />

<!-- Two rows of left / middle / right; below lg the cells stack, with the theme toggle kept beside the title -->
<header
  class="sticky top-0 z-10 grid grid-cols-2 items-center gap-x-4 gap-y-4 border-b border-line bg-bg px-4 py-3 lg:grid-cols-[1fr_auto_1fr]"
>
  <div class="flex items-center gap-3">
    <PageTitle title="elf-tracer" />
    <Dropdown
      label="load"
      search
      title="Load a local ELF ({mod}O) or a bundled test or benchmark"
      groups={loadGroups}
    />
    <input type="file" class="hidden" bind:this={fileInput} onchange={open} />
  </div>

  <div
    class="order-3 col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 lg:order-2 lg:col-span-1 lg:justify-center"
  >
    <button class={button} onclick={onstep} disabled={!loaded} title="Execute one instruction (Enter)"> step </button>
    <button
      class={button}
      onclick={onover}
      disabled={!loaded}
      title="Step, running any call to its return (Shift+Enter)"
    >
      over
    </button>
    <button
      class={button}
      onclick={onout}
      disabled={!loaded}
      title="Run until the current function returns ({mod}Shift+Enter)"
    >
      out
    </button>
    {#if ontest}
      <button class={button} onclick={ontest} title="Run to the end of the current test case (T)">test</button>
    {/if}
    <button
      class="{button} min-w-16 bg-accent text-bg hover:opacity-80"
      onclick={onrun}
      disabled={!loaded}
      title="{running ? 'Pause' : 'Run'} ({mod}Enter)"
    >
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

  <ThemeToggle class="order-2 justify-self-end lg:order-3" />

  <!-- Second row spans the grid: the status is centred on the page itself, so the pc and its symbol get the room either side -->
  <div
    class="relative order-4 col-span-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 min-h-6 lg:col-span-3 lg:flex-nowrap"
  >
    <span class="w-full truncate lg:w-auto lg:max-w-[calc(50%-9rem)]">
      {#if loaded}<span class={muted}>{kind}=</span>{fileName}{/if}
    </span>

    <Prompt text={status} class="w-full lg:absolute lg:left-1/2 lg:w-auto lg:-translate-x-1/2" />

    <!-- The first entry (the pc and its symbol) gives way if space still runs out -->
    <div class="flex w-full min-w-0 flex-wrap gap-x-4 gap-y-1 lg:w-auto lg:max-w-[calc(50%-9rem)] lg:flex-nowrap">
      {#each info as [key, value] (key)}
        <span class="whitespace-nowrap first:truncate"><span class={muted}>{key}=</span>{value}</span>
      {/each}
    </div>
  </div>
</header>
