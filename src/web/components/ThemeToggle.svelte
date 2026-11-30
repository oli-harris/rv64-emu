<script lang="ts">
  import { button } from "../lib/styles";

  // Layout classes from the page's header; the starting theme is set by each page's inline script before first paint
  let { class: className = "" }: { class?: string } = $props();
  let dark = $state(document.documentElement.classList.contains("dark"));

  function toggle() {
    dark = !dark;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }
</script>

<button class="{button} {className}" onclick={toggle} aria-label="Switch to {dark ? 'light' : 'dark'} theme">
  {dark ? "light" : "dark"}
</button>
