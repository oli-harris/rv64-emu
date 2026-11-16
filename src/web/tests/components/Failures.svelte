<script lang="ts">
  import { chevron, heading, muted, panel, summary } from "../../shared/styles";
  import { tracerHref, type Result, type TestFile } from "../run";

  let { failures }: { failures: { test: TestFile; result: Result }[] } = $props();
</script>

<details class="{panel} group/section">
  <summary class="{heading} {summary} text-danger">
    <span class={chevron} aria-hidden="true">▸</span>
    <h2>failures</h2>
    <span class={muted}>{failures.length}</span>
  </summary>
  <ul class="p-3">
    {#each failures as { test, result } (test.name)}
      <li>
        <span class="text-danger">✗</span>
        <a class="underline-offset-4 hover:text-accent hover:underline" href={tracerHref(test)}>{test.name}</a>
        <span class={muted}>— {result.message}</span>
      </li>
    {/each}
  </ul>
</details>
