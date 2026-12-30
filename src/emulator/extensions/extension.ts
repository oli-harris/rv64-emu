import type { DecodedInstruction } from "@/emulator/decoding";
import type Hart from "@/emulator/hart";

export interface Extension {
  name: string;
  instruction: Record<string, number>;
  decode(rawInstruction: number): DecodedInstruction | null;
  execute(decodedInstruction: DecodedInstruction, hart: Hart): void;
}

export function nameOfInstruction(decodedInstruction: DecodedInstruction): string {
  const { extension, instruction } = decodedInstruction;

  const name = Object.entries(extension?.instruction ?? {}).find(([, num]) => num === instruction)?.[0];
  return name ?? "UNKNOWN";
}

export function nameOfExtension(decodedInstruction: DecodedInstruction): string {
  return decodedInstruction.extension?.name ?? "UNKNOWN";
}

export function unhandledInstruction(decodedInstruction: DecodedInstruction): void {
  throw new Error(
    `Unhandled instruction: ${nameOfInstruction(decodedInstruction)} (${nameOfExtension(decodedInstruction)})`
  );
}
