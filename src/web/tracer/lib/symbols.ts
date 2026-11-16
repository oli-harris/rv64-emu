import type { SymbolMap } from "../../../loader/loadElf";

export type SymbolEntry = { address: number; name: string };

// Past this distance from the nearest symbol, an address is probably not part of it
const MAX_OFFSET = 0x10000;

// Sorted by address for symbolize()
// shortcut: drops file names by their address of 0 and "$x" mapping symbols by prefix, filter on symbol type if the loader exposes it
export function sortSymbols(symbols: SymbolMap): SymbolEntry[] {
  return [...symbols]
    .map(([name, address]) => ({ address: Number(address), name }))
    .filter(({ address, name }) => address !== 0 && name !== "" && !name.startsWith("$"))
    .sort((a, b) => a.address - b.address);
}

// "name" or "name+0x10" for the nearest symbol at or below the address
export function symbolize(symbols: SymbolEntry[], address: number): string | undefined {
  let low = 0;
  let high = symbols.length; // first symbol above the address
  while (low < high) {
    const middle = (low + high) >> 1;
    if (symbols[middle].address <= address) low = middle + 1;
    else high = middle;
  }
  if (high === 0) return undefined;

  const { address: base, name } = symbols[high - 1];
  const offset = address - base;
  if (offset >= MAX_OFFSET) return undefined;
  return offset === 0 ? name : `${name}+0x${offset.toString(16)}`;
}
