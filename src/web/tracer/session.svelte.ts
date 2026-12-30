import { CSR, Mode } from "@/emulator/constants";
import Hart from "@/emulator/hart";
import Memory from "@/emulator/memory";
import loadElf, { type ELF } from "@/loader/loadElf";
import { hostAddresses, pollHost, type HostAddresses } from "@/run";
import { describeTestResult } from "@test/test";
import { ABI, callDepthChange, disassemble, hex } from "./lib/disassemble";
import { sortSymbols, symbolize, type SymbolEntry } from "./lib/symbols";
import type { MemoryLine, Row, Value } from "./lib/types";

// shortcut: fixed 16 MiB of RAM from the lowest segment, size it from the ELF if a program needs more
const MEMORY_SIZE = 16 * 1024 * 1024;
// shortcut: runs on the main thread in per-frame batches, move to a Worker once the cores share an interface
const STEPS_PER_FRAME = 20_000;
// Both listings render a fixed window around their address and scroll inside it
const DISASSEMBLY_BYTES = 1024;
const MEMORY_ROWS = 80;
const MEMORY_ROWS_BEFORE = 16; // lines kept above the memory address, so you can scroll back from it
const GP = 3; // riscv-tests keep the number of the running test case in gp

const CSR_NAMES = Object.keys(CSR).map((name) => name.toLowerCase());
const CSR_ADDRESSES = Object.values(CSR);

export type View = {
  pc: number;
  info: [key: string, value: string][];
  registers: Value[];
  csrs: Value[];
  anchor: number;
  rows: Row[];
  memory: MemoryLine[];
  memoryAnchor: number; // the memory address the listing scrolls to
};

// The debugger session. The emulator is plain mutable state; `view` is the snapshot the page renders, rebuilt by refresh()
export class TracerSession {
  view = $state.raw<View>();
  symbols = $state.raw<SymbolEntry[]>([]);
  isTest = $state(false);
  running = $state(false);
  status = $state("Ready");
  fileName = $state("");
  // What the header calls the program: test= / bench= for the bundled binaries, from their URL alone
  kind = $state<"file" | "test" | "bench">("file");
  breakpoints = $state.raw(new Set<number>());
  disassemblyAddress = $state("pc");
  memoryAddress = $state("");

  private elf: ELF | undefined;
  private hart: Hart | undefined;
  private labels = new Map<number, string>(); // address -> symbol
  private host: HostAddresses | undefined;
  private steps = 0;
  // Step over / out: calls entered minus returns taken since it began, and what to report when that goes negative
  private tracking: { depth: number; done: string } | undefined;
  // Run one test: the test case being waited on, 0 until the program starts one
  private testRun: { test: bigint } | undefined;
  // The memory window as of the last step, for highlighting writes; -1 marks an unmapped byte
  private previousMemory: { start: number; bytes: Int16Array } | undefined;

  // Accepts a symbol, "pc", a register name or a hex address
  private parseAddress(text: string): number | undefined {
    const name = text.trim();
    const symbol = this.elf?.symbols.get(name);
    if (symbol !== undefined) return Number(symbol);

    if (this.hart && name === "pc") return this.hart.programCounter;
    const register = ABI.indexOf(name);
    if (this.hart && register !== -1) return Number(this.hart.register.get(register));

    const address = parseInt(name, 16);
    return Number.isNaN(address) ? undefined : address;
  }

  // "Running test 9" when the program is a riscv-test that has started a test case
  private describe(text: string, joiner = " in"): string {
    const test = this.isTest && this.hart ? this.hart.register.get(GP) : 0n;
    return test > 0n ? `${text}${joiner} test ${test}` : text;
  }

  // `stepped` is false for redraws that did not execute anything, which must keep the current highlights
  private values(names: string[], read: (index: number) => bigint, stepped: boolean, previous?: Value[]): Value[] {
    return names.map((name, index) => {
      const raw = read(index);
      const value = hex(raw, 16);
      const before = previous?.[index];
      const changed = before !== undefined && (stepped ? before.value !== value : before.changed);
      return { name, value, symbol: symbolize(this.symbols, Number(raw)), changed };
    });
  }

  private memoryLines(memory: Memory, start: number, stepped: boolean): MemoryLine[] {
    const bytes = new Int16Array(MEMORY_ROWS * 16);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = memory.withinBounds(start + i, 1) ? memory.view.getUint8(start + i - memory.offset) : -1;
    }

    const before = this.previousMemory?.start === start ? this.previousMemory.bytes : undefined;
    if (stepped || before === undefined) this.previousMemory = { start, bytes };

    return Array.from({ length: MEMORY_ROWS }, (_, row) => {
      const line = [...bytes.subarray(row * 16, row * 16 + 16)];
      return {
        address: hex(start + row * 16, 8),
        bytes: line.map((byte, column) => ({
          text: byte < 0 ? "--" : hex(byte, 2),
          changed: before !== undefined && before[row * 16 + column] !== byte,
        })),
        text: line
          .map((byte) => (byte < 0 ? " " : byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : "."))
          .join(""),
      };
    });
  }

  private refresh(stepped = false) {
    const current = this.hart;
    if (!current) return;

    const pc = current.programCounter;
    const pcSymbol = symbolize(this.symbols, pc);

    // The window only moves in half-window jumps, so rows stay put while the anchor moves within it
    const target = this.parseAddress(this.disassemblyAddress) ?? pc;
    const anchor = target - (target % 4);
    const half = DISASSEMBLY_BYTES / 2;
    const start = Math.max(0, Math.floor(anchor / half) * half - half / 2);
    const memoryAnchor = this.parseAddress(this.memoryAddress) ?? pc;

    this.view = {
      pc,
      info: [
        ["pc", hex(pc, 8) + (pcSymbol === undefined ? "" : ` <${pcSymbol}>`)],
        [
          "mode",
          (Object.entries(Mode).find(([, value]) => value === current.mode)?.[0] ?? String(current.mode)).toLowerCase(),
        ],
        ["steps", this.steps.toLocaleString()],
        ...(this.isTest ? [["test", String(current.register.get(GP))] satisfies [string, string]] : []),
      ],
      registers: this.values(ABI, (index) => current.register.get(index), stepped, this.view?.registers),
      csrs: this.values(CSR_NAMES, (index) => current.csr[CSR_ADDRESSES[index]], stepped, this.view?.csrs),
      anchor,
      rows: Array.from({ length: DISASSEMBLY_BYTES / 4 }, (_, index) => {
        const address = start + index * 4;
        const instruction = disassemble(current, address);
        const jump = instruction.target;
        return {
          address,
          label: this.labels.get(address),
          instruction,
          target: jump === undefined ? undefined : (symbolize(this.symbols, jump) ?? hex(jump, 8)),
        };
      }),
      memory: this.memoryLines(current.memory, Math.max(0, memoryAnchor - MEMORY_ROWS_BEFORE * 16), stepped),
      memoryAnchor,
    };
  }

  // Returns true when execution should stop: breakpoint, step over / out or test case finished, tohost written, or an emulator error
  private advance(count: number): boolean {
    const hart = this.hart;
    if (!hart) return true;
    const stops = this.breakpoints;

    try {
      for (let i = 0; i < count; i++) {
        const depthChange = this.tracking ? callDepthChange(hart) : 0;
        hart.step();
        this.steps++;

        if (this.tracking) {
          this.tracking.depth += depthChange;
          if (this.tracking.depth < 0) {
            this.status = this.describe(this.tracking.done);
            return true;
          }
        }
        if (this.testRun) {
          // A riscv-test only moves gp on once the previous case's checks have all passed
          const test = hart.register.get(GP);
          if (test !== this.testRun.test) {
            if (this.testRun.test !== 0n) {
              this.status = `Passed test ${this.testRun.test}`;
              return true;
            }
            this.testRun.test = test;
          }
        }
        if (stops.has(hart.programCounter)) {
          this.status = this.describe(`Breakpoint at ${hex(hart.programCounter, 8)}`);
          return true;
        }
      }

      if (this.host !== undefined) {
        const value = pollHost(hart, this.host);
        if (value !== 0n) {
          if (!this.isTest) this.status = `Halted: tohost = 0x${hex(value, 1)}`;
          else this.status = value === 1n ? "Passed all tests" : describeTestResult(value);
          return true;
        }
      }
    } catch (error) {
      this.status = String(error);
      return true;
    }

    return false;
  }

  private frame = () => {
    if (!this.running) return;
    this.running = !this.advance(STEPS_PER_FRAME);
    if (this.running) this.status = this.describe("Running", "");
    else this.pause();
    this.refresh(true);
    if (this.running) requestAnimationFrame(this.frame);
  };

  private run() {
    this.running = true;
    this.status = this.describe("Running", "");
    requestAnimationFrame(this.frame);
  }

  private pause() {
    this.running = false;
    this.tracking = undefined;
    this.testRun = undefined;
  }

  // The handlers below are arrow fields so the page can pass them straight to child components

  step = () => {
    this.pause();
    if (!this.advance(1)) this.status = this.describe("Stepped");
    this.refresh(true);
  };

  // A call runs to its matching return; anything else is a plain step
  stepOver = () => {
    if (!this.hart || callDepthChange(this.hart) <= 0) return this.step();

    this.pause();
    const stopped = this.advance(1);
    this.refresh(true);
    if (stopped) return;
    this.tracking = { depth: 0, done: "Stepped over" };
    this.run();
  };

  stepOut = () => {
    this.pause();
    this.tracking = { depth: 0, done: "Stepped out" };
    this.run();
  };

  // Runs to the end of the current test case, or of the first one if none has started
  runTest = () => {
    if (!this.hart) return;
    this.pause();
    this.testRun = { test: this.hart.register.get(GP) };
    this.run();
  };

  toggleRun = () => {
    if (this.running) {
      this.pause();
      this.status = this.describe("Paused");
    } else {
      this.run();
    }
  };

  reset = () => {
    const elf = this.elf;
    if (!elf) return;
    this.pause();

    const base = Math.min(...elf.segments.map((segment) => Number(segment.vaddr)));
    const memory = new Memory(MEMORY_SIZE, base);
    for (const segment of elf.segments) {
      memory.loadBinary(segment.data, Number(segment.vaddr));
    }

    this.hart = new Hart(memory, Number(elf.entry));
    this.steps = 0;
    this.status = "Ready";
    this.view = undefined; // nothing counts as changed on a fresh machine
    this.previousMemory = undefined;
    this.refresh();
  };

  private load(file: ArrayBuffer) {
    const elf = loadElf(file);
    this.elf = elf;
    this.symbols = sortSymbols(elf.symbols);
    this.labels = new Map(this.symbols.map(({ address, name }) => [address, name]));

    this.host = elf.symbols.has("tohost") && elf.symbols.has("fromhost") ? hostAddresses(elf) : undefined;
    // riscv-tests all link the same pass / fail / tohost harness
    this.isTest = this.host !== undefined && elf.symbols.has("pass") && elf.symbols.has("fail");

    this.breakpoints = new Set();
    this.disassemblyAddress = "pc";
    this.memoryAddress = hex(elf.entry, 8);
    this.reset();
  }

  private open(name: string, buffer: Promise<ArrayBuffer>, kind: typeof this.kind = "file") {
    this.fileName = name;
    this.kind = kind;
    buffer.then((bytes) => this.load(bytes)).catch((error: unknown) => (this.status = String(error)));
  }

  openFile = (file: File) => this.open(file.name, file.arrayBuffer());

  // For links from other pages, e.g. a test on the compliance page
  openUrl = (url: string, name = url.split("/").findLast((part) => part !== "") ?? url) =>
    this.open(
      name,
      fetch(url).then((response) => {
        if (!response.ok) throw new Error(`Could not load ${name}: HTTP ${response.status}`);
        return response.arrayBuffer();
      }),
      url.includes("/bench/") ? "bench" : url.includes("/test/") ? "test" : "file"
    );

  toggleBreakpoint = (address: number) => {
    const next = new Set(this.breakpoints);
    if (!next.delete(address)) next.add(address);
    this.breakpoints = next;
  };

  addBreakpoint = (text: string) => {
    const address = this.parseAddress(text);
    if (address === undefined) this.status = "Breakpoint: expected a hex address or symbol name";
    else this.toggleBreakpoint(address);
  };

  showDisassembly = (address: string) => {
    this.disassemblyAddress = address;
    this.refresh();
  };

  showMemory = (address: string) => {
    this.memoryAddress = address;
    this.refresh();
  };
}
