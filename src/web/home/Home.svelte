<script lang="ts">
  import Prompt from "../components/Prompt.svelte";
  import ThemeToggle from "../components/ThemeToggle.svelte";
  import { runTest, tests, unsupportedEnvs } from "../tests/run";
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
      name: "tracer",
      href: "./tracer.html",
      about: "step through an",
      link: { text: "ELF", href: "https://en.wikipedia.org/wiki/Executable_and_Linkable_Format" },
    },
    { name: "source", href: "https://github.com/oli-harris/rv64-emu", about: "code on GitHub" },
  ];

  let status = $state("booting...");

  // A live check that the emulator works: run every supported riscv-test and report each suite's pass count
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
    status = [...suites]
      .map(([name, { passed, total }]) => `${name} ${passed}/${total} ${passed === total ? "✓" : "✗"}`)
      .join("  ·  ");
  }

  boot().catch((error: unknown) => (status = `boot failed: ${String(error)}`));
</script>

<div class="flex min-h-dvh flex-col items-center gap-8 px-4 pt-16">
  <ThemeToggle class="shrink-0 absolute top-4 right-4" />
  <Banner />
  <Prompt text={status} />

  <main class="w-full max-w-xl border border-line bg-panel p-6">
    <h1 class="font-bold text-accent"><span class="text-dim">/home/</span>rv64/</h1>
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
      <a href="https://www.qemu.org/" class="hover:underline">QEMU</a> on a Web Browser? Combining
      <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript" class="hover:underline">JavaScript</a> and
      <a href="https://webassembly.org/" class="hover:underline">WebAssembly</a>
    </h3>
    <p class="text-dim mt-1">Oliver Harris · 2026/27</p>
  </footer>
</div>
