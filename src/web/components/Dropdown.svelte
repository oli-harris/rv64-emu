<script lang="ts" module>
  export type DropdownItem = { label: string; action: () => void };
  export type DropdownGroup = { label?: string; items: DropdownItem[] };
</script>

<script lang="ts">
  import { button, muted, panel } from "../lib/styles";

  // search: show a filter box at the top of the menu, for long lists
  type Props = { label: string; title?: string; groups: DropdownGroup[]; search?: boolean; class?: string };
  let { label, title, groups, search = false, class: className = "" }: Props = $props();

  let open = $state(false);
  let query = $state("");
  let root: HTMLDivElement;
  let trigger: HTMLButtonElement;
  let searchInput: HTMLInputElement | undefined = $state();

  // Substring match on the item, or the whole group when its heading matches (e.g. "benchmarks")
  const shown = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    const matches = (text = "") => text.toLowerCase().includes(needle);
    return groups
      .map((group) =>
        matches(group.label) ? group : { ...group, items: group.items.filter((item) => matches(item.label)) }
      )
      .filter((group) => group.items.length > 0);
  });

  const items = () => [...root.querySelectorAll<HTMLButtonElement>("[role=menuitem]")];

  function close(refocus = false) {
    open = false;
    query = "";
    if (refocus) trigger.focus();
  }

  function choose(item: DropdownItem) {
    close(true);
    item.action();
  }

  // Menu-button keyboard pattern: arrows cycle through the items then the search box below them,
  // Escape closes back onto the trigger, and Enter in the search box picks the first match
  function onkeydown(event: KeyboardEvent) {
    if (!open) return;
    const list = items();
    const cycle: HTMLElement[] = searchInput ? [...list, searchInput] : list;
    const inSearch = searchInput !== undefined && document.activeElement === searchInput;
    const index = cycle.indexOf(document.activeElement as HTMLElement);
    let next: number | undefined;
    if (event.key === "ArrowDown") next = (index + 1) % cycle.length;
    else if (event.key === "ArrowUp") next = (index - 1 + cycle.length) % cycle.length;
    else if (event.key === "Home" && !inSearch) next = 0;
    else if (event.key === "End" && !inSearch) next = list.length - 1;
    else if (event.key === "Enter" && inSearch) list[0]?.click();
    else if (event.key === "Escape") close(true);
    else if (event.key === "Tab") close();
    else return;
    event.preventDefault();
    event.stopPropagation(); // keep page shortcuts (Enter, T, R) out of the menu
    if (next !== undefined) cycle[next]?.focus();
  }

  async function toggle() {
    if (open) return close();
    open = true;
    await Promise.resolve(); // wait for the menu to render before focusing into it
    (searchInput ?? items()[0])?.focus();
  }
</script>

<!-- Clicking anywhere outside closes the menu -->
<svelte:window onpointerdown={(event) => open && !root.contains(event.target as Node) && close()} />

<div class="relative {className}" bind:this={root} {onkeydown} role="presentation">
  <button class={button} bind:this={trigger} onclick={toggle} aria-haspopup="menu" aria-expanded={open} {title}>
    {label} <span aria-hidden="true">▾</span>
  </button>

  {#if open}
    <div class="{panel} absolute left-0 top-full z-20 mt-1 flex max-h-[60vh] min-w-48 flex-col shadow-lg">
      <div class="overflow-y-auto py-1" role="menu" aria-label={label}>
        {#each shown as group, index (group.label ?? index)}
          {#if group.label}
            <div class="{muted} px-3 pt-2 pb-1 text-xs" role="presentation">{group.label}</div>
          {/if}
          {#each group.items as item (item.label)}
            <button
              class="block w-full cursor-pointer px-3 py-1 text-left whitespace-nowrap hover:bg-accent hover:text-bg focus-visible:bg-accent focus-visible:text-bg focus-visible:outline-none"
              role="menuitem"
              tabindex="-1"
              onclick={() => choose(item)}
            >
              {item.label}
            </button>
          {/each}
          {#if index < shown.length - 1}<div class="my-1 border-t border-line" role="separator"></div>{/if}
        {:else}
          <div class="{muted} px-3 py-1">no matches</div>
        {/each}
      </div>
      {#if search}
        <label class="flex items-center gap-2 border-t border-line px-3 py-1.5 focus-within:bg-bg">
          <span class="text-accent" aria-hidden="true">&gt;</span>
          <input
            class="min-w-0 flex-1 bg-transparent text-fg caret-accent outline-none placeholder:text-dim"
            bind:this={searchInput}
            bind:value={query}
            placeholder="search"
            aria-label="Search {label}"
            spellcheck="false"
            autocomplete="off"
          />
        </label>
      {/if}
    </div>
  {/if}
</div>
