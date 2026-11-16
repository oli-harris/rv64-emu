<script lang="ts">
  // 5x7 pixel glyphs, one string per row
  const GLYPHS: Record<string, string[]> = {
    R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  };
  const TEXT = "RV64";
  const WIDTH = TEXT.length * 6 - 1; // 5 wide plus a 1 pixel gap

  // Every lit pixel as one unit square, all in a single path
  const path = [...TEXT]
    .flatMap((char, index) =>
      GLYPHS[char].flatMap((row, y) => [...row].map((cell, x) => (cell === "#" ? `M${index * 6 + x} ${y}h1v1h-1z` : ""))),
    )
    .join("");
</script>

<svg class="w-full max-w-md" viewBox="-1 -1 {WIDTH + 2.5} 9.5" role="img" aria-label="RV64">
  <defs>
    <linearGradient id="banner-fill" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" style:stop-color="color-mix(in oklab, var(--accent) 85%, var(--bg))" />
      <stop offset="1" style:stop-color="color-mix(in oklab, var(--warn) 90%, var(--bg))" />
    </linearGradient>
    <linearGradient id="banner-shine" x1="0" x2="1">
      <stop offset="0" stop-color="white" stop-opacity="0" />
      <stop offset="0.5" stop-color="white" stop-opacity="0.6" />
      <stop offset="1" stop-color="white" stop-opacity="0" />
    </linearGradient>
    <clipPath id="banner-pixels"><path d={path} /></clipPath>
  </defs>

  <!-- Drop shadow, then the outlined letters; the stroke is drawn under the fill so only its outer half shows.
       The shadow's wide stroke reaches back under the outline so no background shows through at inner corners -->
  <path d={path} transform="translate(0.7 0.7)" fill="var(--line)" stroke="var(--line)" stroke-width="1" opacity="0.5" />
  <path d={path} fill="none" stroke="var(--dim)" stroke-width="0.5" stroke-linejoin="miter" opacity="0.6" />
  <path d={path} fill="url(#banner-fill)" />

  <g clip-path="url(#banner-pixels)" aria-hidden="true">
    <rect class="shine" x="-6" y="-2" width="4" height="12" fill="url(#banner-shine)" />
  </g>
</svg>

<style>
  path {
    shape-rendering: crispEdges;
  }

  /* Sweeps across in the first 40% of each cycle, then rests off to the right */
  .shine {
    animation: shine 3.5s ease-in-out infinite;
  }

  @keyframes shine {
    from {
      transform: translateX(0) skewX(-20deg);
    }
    40%,
    to {
      transform: translateX(36px) skewX(-20deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .shine {
      display: none;
    }
  }
</style>
