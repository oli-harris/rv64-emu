const units = ["byte", "kilobyte", "megabyte", "gigabyte"];

// Binary steps (1 KB = 1024 bytes), as memory sizes are powers of two, e.g. 1048576 -> "1 MB"
export function formatBytes(bytes: number): string {
  const exponent = Math.min(Math.floor(Math.log2(Math.max(bytes, 1)) / 10), units.length - 1);
  return new Intl.NumberFormat("en", {
    style: "unit",
    unit: units[exponent],
    maximumFractionDigits: 1,
  }).format(bytes / 1024 ** exponent);
}
