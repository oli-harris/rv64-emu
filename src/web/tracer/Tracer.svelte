<script lang="ts">
  import { muted, panel } from "../shared/styles";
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
  const view = $derived(session.view);
</script>

<Header
  loaded={view !== undefined}
  running={session.running}
  status={session.status}
  fileName={session.fileName}
  info={view ? [...view.info, ["breakpoints", String(session.breakpoints.size)]] : []}
  onopen={session.openFile}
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
      class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:h-full xl:grid-cols-[minmax(0,1fr)_auto_auto] xl:grid-rows-[minmax(0,1fr)]"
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

      <MemoryView lines={view.memory} address={session.memoryAddress} onaddress={session.showMemory} />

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
        <span class={muted}>&gt;</span> open a RISC-V ELF to step through it, e.g. test/riscv/rv64ui/rv64ui-p-add
      </p>
    </div>
  {/if}
</main>
