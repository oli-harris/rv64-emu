<script lang="ts">
  import { muted, panel } from "../lib/styles";
  import Csrs from "./components/Csrs.svelte";
  import Disassembly from "./components/Disassembly.svelte";
  import Header from "./components/Header.svelte";
  import MemoryView from "./components/Memory.svelte";
  import Registers from "./components/Registers.svelte";
  import Symbols from "./components/Symbols.svelte";
  import { TracerSession } from "./session.svelte";

  const session = new TracerSession();
  // tracer.html?elf=<url> opens that ELF straight away
  const elfUrl = new URLSearchParams(location.search).get("elf");
  if (elfUrl) session.openUrl(elfUrl);

  // Keep ?elf= in the address bar in step with what's loaded, so the page can be shared
  function setElfParam(url?: string) {
    history.replaceState(null, "", url === undefined ? location.pathname : `?${new URLSearchParams({ elf: url })}`);
  }
  const view = $derived(session.view);
</script>

<Header
  loaded={view !== undefined}
  running={session.running}
  status={session.status}
  fileName={session.fileName}
  info={view ? [...view.info, ["breakpoints", String(session.breakpoints.size)]] : []}
  kind={session.kind}
  onopen={(file) => {
    session.openFile(file);
    setElfParam(); // a local file can't be linked to
  }}
  onopenurl={(url) => {
    session.openUrl(url);
    setElfParam(url);
  }}
  onstep={session.step}
  onover={session.stepOver}
  onout={session.stepOut}
  ontest={session.isTest ? session.runTest : undefined}
  onrun={session.toggleRun}
  onreset={session.reset}
  onbreak={session.addBreakpoint}
/>

<main class="p-4 xl:min-h-0 xl:flex-1">
  {#if view}
    <div
      class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] xl:h-full xl:grid-cols-[minmax(0,1fr)_auto_auto] xl:grid-rows-[minmax(0,1fr)]"
    >
      <Disassembly
        rows={view.rows}
        pc={view.pc}
        anchor={view.anchor}
        address={session.disassemblyAddress}
        breakpoints={session.breakpoints}
        onaddress={session.showDisassembly}
        ontoggle={session.toggleBreakpoint}
      />

      <MemoryView
        lines={view.memory}
        anchor={view.memoryAnchor}
        address={session.memoryAddress}
        onaddress={session.showMemory}
      />

      <div class="flex flex-col gap-4 xl:min-h-0 xl:overflow-y-auto">
        <Registers items={view.registers} />
        <Csrs items={view.csrs} />
        <Symbols symbols={session.symbols} ondisassembly={session.showDisassembly} onmemory={session.showMemory} />
      </div>
    </div>
  {:else}
    <div class="{panel} mx-auto mt-16 max-w-xl p-6">
      <p class="text-accent">no program loaded...</p>
      <p class="mt-2">
        <span class={muted}>&gt;</span> open a RISC-V ELF to step through it
      </p>
    </div>
  {/if}
</main>
