<script lang="ts">
  import { chevron, heading, innerChevron, muted, panel, summary } from "../../shared/styles";
  import { passedCount, unsupportedEnvs, type Result, type TestFile } from "../run";
  import TestCell from "./TestCell.svelte";

  type Props = {
    suite: string;
    files: TestFile[];
    results: ReadonlyMap<string, Result>;
    current?: string; // name of the test being run
  };
  let { suite, files, results, current }: Props = $props();

  const ENV_NAMES: Record<string, string> = { p: "physical memory", v: "virtual memory" };
  const envs = $derived(Map.groupBy(files, (test) => test.env));
</script>

<details class="{panel} group/section" open>
  <summary class="{heading} {summary}">
    <span class={chevron} aria-hidden="true">▸</span>
    <h2>{suite}</h2>
    <span class={muted}>{passedCount(files, results)}/{files.length}</span>
  </summary>
  <div class="flex flex-col gap-4 p-3">
    {#each envs as [env, envFiles] (env)}
      <!-- Groups that cannot pass yet start collapsed -->
      <details class="group/inner" open={!unsupportedEnvs.has(env)}>
        <summary class="mb-2 flex items-center gap-2 {summary}">
          <span class={innerChevron} aria-hidden="true">▸</span>
          <h3>
            {env}
            <span class={muted}>
              · {ENV_NAMES[env] ?? "environment"} · {passedCount(envFiles, results)}/{envFiles.length}
            </span>
          </h3>
        </summary>
        <ul class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-1">
          {#each envFiles as test (test.name)}
            <TestCell
              {test}
              label={test.name.slice(suite.length + env.length + 2)}
              result={results.get(test.name)}
              running={current === test.name}
            />
          {/each}
        </ul>
      </details>
    {/each}
  </div>
</details>
