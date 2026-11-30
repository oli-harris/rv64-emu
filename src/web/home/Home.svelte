<script lang="ts">
  import Prompt from "../components/Prompt.svelte";
  import ThemeToggle from "../components/ThemeToggle.svelte";
  import { averageMips, defaultConfig } from "@bench/run";
  import { bench, benchmarks } from "../benchmarks/run";
  import { runTest, tests, unsupportedEnvs } from "../tests/run";
  import { detectBrowser, type Browser } from "../lib/browser";
  import Banner from "./Banner.svelte";

  type Page = {
    name: string;
    href: string;
    about: string;
    link?: { text: string; href: string }; // shown after `about`
  };

  const pages: Page[] = [
    {
      name: "tests",
      href: "./tests.html",
      about: "compliance against",
      link: { text: "riscv-tests", href: "https://github.com/riscv-software-src/riscv-tests" },
    },
    {
      name: "benchmarks",
      href: "./benchmarks.html",
      about: "timings for the rv64im",
      link: {
        text: "riscv-benchmarks",
        href: "https://github.com/riscv-software-src/riscv-tests/tree/master/benchmarks",
      },
    },
    {
      name: "tracer",
      href: "./tracer.html",
      about: "step through an",
      link: { text: "ELF", href: "https://en.wikipedia.org/wiki/Executable_and_Linkable_Format" },
    },
    { name: "source", href: "https://github.com/oli-harris/rv64-emu", about: "code on GitHub" },
  ];

  let status = $state("booting...");
  let measuredIn = $state<Browser>(); // set once the MIPS figure is in, to say where it was measured

  // A live check that the emulator works: run every supported riscv-test and report each suite's pass count,
  // then a quick speed figure from the benchmarks
  async function boot() {
    const supported = tests.filter((test) => !unsupportedEnvs.has(test.env));
    const buffers = await Promise.all(
      supported.map((test) => fetch(test.url).then((response) => response.arrayBuffer()))
    );
    const suites = new Map<string, { passed: number; total: number }>();
    for (const [index, test] of supported.entries()) {
      const suite = suites.get(test.suite) ?? { passed: 0, total: 0 };
      suite.total++;
      if (runTest(buffers[index]).passed) suite.passed++;
      suites.set(test.suite, suite);
    }
    const passes = [...suites]
      .map(([name, { passed, total }]) => `${name} ${passed}/${total} ${passed === total ? "✓" : "✗"}`)
      .join("  ·  ");
    status = `${passes}  ·  measuring...`;

    // A few runs each rather than the benchmarks page's full budget, so this takes ~0.1 s, not seconds
    const results = [];
    for (const { name } of benchmarks) {
      results.push(await bench(name, { ...defaultConfig, minRepeats: 3, minTotalMs: 0 }));
    }
    const mips = averageMips(results);
    status = `${passes}${Number.isFinite(mips) ? `  ·  ${mips.toFixed(1)} MIPS` : ""}`;
    if (Number.isFinite(mips)) measuredIn = detectBrowser(navigator.userAgent);
  }

  boot().catch((error: unknown) => (status = `boot failed: ${String(error)}`));
</script>

<div class="flex min-h-dvh flex-col items-center gap-8 px-4 pt-16">
  <ThemeToggle class="shrink-0 absolute top-4 right-4" />
  <Banner />
  <Prompt text={status}>
    {#if measuredIn}
      <span
        >in {measuredIn.name} <span class="text-dim"
          >(<a class="underline underline-offset-4 hover:text-accent" href={measuredIn.url}>{measuredIn.engine}</a
          >)</span
        ></span
      >
    {/if}
  </Prompt>

  <main class="w-full max-w-xl border border-line bg-panel p-6">
    <h1 class="font-bold text-accent"><span class="text-dim">/home/</span>rv64/</h1>
    <p class="mt-2 text-dim">
      a 64-bit
      <a
        class="underline underline-offset-4 hover:text-accent"
        href="https://docs.riscv.org/reference/isa/v20260120/unpriv/unpriv-index.html"
        title="The RISC-V Instruction Set Manual, Volume I">RISC-V</a
      >
      emulator that runs in your browser.
    </p>
    <nav class="mt-4">
      <ul class="flex flex-col gap-2">
        {#each pages as page (page.name)}
          <li>
            <span class="text-dim">&gt;</span>
            <a class="text-accent underline-offset-4 hover:underline" href={page.href}>{page.name}</a>
            <span class="text-dim">
              — {page.about}
              {#if page.link}<a class="underline underline-offset-4 hover:text-accent" href={page.link.href}
                  >{page.link.text}</a
                >{/if}
            </span>
          </li>
        {/each}
      </ul>
    </nav>
  </main>

  <footer class="mt-auto w-full max-w-xl gap-4 border-t border-line py-2 mb-2 text-center">
    <h3>
      <a
        href="https://www.usenix.org/legacy/event/usenix05/tech/freenix/bellard.html"
        title="Bellard, QEMU, a Fast and Portable Dynamic Translator (USENIX 2005)"
        class="hover:underline">QEMU</a
      >
      on a
      <a
        href="https://www.w3.org/People/Berners-Lee/WorldWideWeb.html"
        title="Berners-Lee, WorldWideWeb: the first web browser (1990)"
        class="hover:underline">Web Browser</a
      >? Combining
      <a
        href="https://dl.acm.org/doi/10.1145/3386327"
        title="Wirfs-Brock and Eich, JavaScript: The First 20 Years (HOPL 2020)"
        class="hover:underline">JavaScript</a
      >
      and
      <a
        href="https://dl.acm.org/doi/10.1145/3062341.3062363"
        title="Haas et al., Bringing the Web up to Speed with WebAssembly (PLDI 2017)"
        class="hover:underline">WebAssembly</a
      >
    </h3>
    <p class="text-dim mt-1">
      <a href="https://www.linkedin.com/in/oliverharris7" class="hover:underline">Oliver Harris</a> · 2026/27
    </p>
  </footer>
</div>
