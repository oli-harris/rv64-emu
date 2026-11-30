// Shared Tailwind class strings. Colours are theme tokens from app.css, so nothing here needs a dark: variant
export const panel = "border border-line bg-panel";
export const heading = "flex h-9 shrink-0 items-center gap-3 border-b border-line px-3 text-accent";
export const button =
  "cursor-pointer border border-line px-2 py-1 text-accent hover:bg-accent hover:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-accent";
export const input =
  "w-36 border border-line bg-bg px-2 py-1 text-fg placeholder:text-dim focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40";
export const muted = "text-dim";
export const changed = "font-bold text-warn";
// A listing that scrolls inside its panel: capped below xl, where the page scrolls, and filling the column above
export const scroller = "relative max-h-[70vh] overflow-auto xl:max-h-none xl:min-h-0 xl:flex-1";
// Native <details>: hide the default marker and rotate a ▸ chevron instead. Groups are named so a nested
// section's chevron follows its own <details>, not the outer one: use group/section outside, group/inner inside
export const summary =
  "cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent";
export const chevron = "inline-block transition-transform motion-reduce:transition-none group-open/section:rotate-90";
export const innerChevron =
  "inline-block transition-transform motion-reduce:transition-none group-open/inner:rotate-90";
