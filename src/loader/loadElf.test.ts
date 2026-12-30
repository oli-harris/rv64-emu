import { describe, expect, it } from "vitest";
import loadElf, {
  isElf64,
  isElfFile,
  isLittleEndian,
  parseElfHeader,
  parseProgramHeaders,
  parseSectionHeaders,
  parseSymbolTable,
  readNullTerminatedString,
} from "./loadElf";

const EHDR_SIZE = 64;
const PH_SIZE = 56;
const SH_SIZE = 64;
const SYM_SIZE = 24;

const PT_LOAD = 1;
const PT_NOTE = 4;
const SHT_STRTAB = 3;
const SHT_SYMTAB = 2;

const SEGMENT = [0x13, 0x00, 0x00, 0x00]; // nop
const STRTAB = "\0_start\0tohost\0";
const SYMBOLS = [
  { name: 1, addr: 0x80000000n }, // _start
  { name: 8, addr: 0x80001000n }, // tohost
];

const VALID_ELF = {
  magic: [0x7f, 0x45, 0x4c, 0x46],
  elfClass: 2,
  endian: 1,
  type: 2,
  machine: 0xf3,
  entry: 0x80000000n,
  phTypes: [PT_LOAD], // one program header is written per entry
  phnum: undefined as number | undefined, // defaults to phTypes.length
  shnum: 3, // null, .strtab, .symtab
};

// Layout: ELF header | program headers | segment | .strtab | .symtab | section headers
function layout(phCount: number) {
  const phoff = EHDR_SIZE;
  const segOff = phoff + PH_SIZE * phCount;
  const strOff = segOff + SEGMENT.length;
  const symOff = strOff + STRTAB.length;
  const symSize = SYM_SIZE * (SYMBOLS.length + 1);
  const shoff = symOff + symSize;
  return { phoff, segOff, strOff, symOff, symSize, shoff, size: shoff + SH_SIZE * 3 };
}

// Build a valid RISC-V ELF64 executable with a loadable segment and a symbol table
function makeElf(options: Partial<typeof VALID_ELF> = {}): ArrayBuffer {
  const o = { ...VALID_ELF, ...options };
  const l = layout(o.phTypes.length);

  const buffer = new ArrayBuffer(l.size);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  bytes.set(o.magic, 0);
  bytes[4] = o.elfClass;
  bytes[5] = o.endian;
  view.setUint16(16, o.type, true);
  view.setUint16(18, o.machine, true);
  view.setBigUint64(24, o.entry, true);
  view.setBigUint64(32, BigInt(l.phoff), true);
  view.setBigUint64(40, BigInt(l.shoff), true);
  view.setUint16(54, PH_SIZE, true);
  view.setUint16(56, o.phnum ?? o.phTypes.length, true);
  view.setUint16(58, SH_SIZE, true);
  view.setUint16(60, o.shnum, true);
  view.setUint16(62, 1, true);

  o.phTypes.forEach((type, i) => {
    const p = l.phoff + i * PH_SIZE;
    view.setUint32(p, type, true);
    view.setUint32(p + 4, 0b101, true); // R+X
    view.setBigUint64(p + 8, BigInt(l.segOff), true);
    view.setBigUint64(p + 16, 0x80000000n, true);
    view.setBigUint64(p + 24, 0x80000000n, true);
    view.setBigUint64(p + 32, BigInt(SEGMENT.length), true);
    view.setBigUint64(p + 40, BigInt(SEGMENT.length), true);
    view.setBigUint64(p + 48, 0x1000n, true);
  });

  bytes.set(SEGMENT, l.segOff);
  bytes.set(new TextEncoder().encode(STRTAB), l.strOff);

  // entry 0 is the null symbol
  SYMBOLS.forEach(({ name, addr }, i) => {
    const s = l.symOff + (i + 1) * SYM_SIZE;
    view.setUint32(s, name, true);
    view.setBigUint64(s + 8, addr, true);
  });

  // section 0 is the null section
  const strtab = l.shoff + SH_SIZE;
  view.setUint32(strtab + 4, SHT_STRTAB, true);
  view.setBigUint64(strtab + 24, BigInt(l.strOff), true);
  view.setBigUint64(strtab + 32, BigInt(STRTAB.length), true);

  const symtab = l.shoff + 2 * SH_SIZE;
  view.setUint32(symtab + 4, SHT_SYMTAB, true);
  view.setBigUint64(symtab + 24, BigInt(l.symOff), true);
  view.setBigUint64(symtab + 32, BigInt(l.symSize), true);
  view.setUint32(symtab + 40, 1, true); // link -> .strtab
  view.setBigUint64(symtab + 56, BigInt(SYM_SIZE), true);

  return buffer;
}

const bytesOf = (options: Partial<typeof VALID_ELF> = {}) => new Uint8Array(makeElf(options));

describe("isElfFile", () => {
  it("accepts the ELF magic", () => {
    expect(isElfFile(bytesOf())).toBe(true);
  });

  it("rejects a wrong magic", () => {
    expect(isElfFile(bytesOf({ magic: [0, 0x45, 0x4c, 0x46] }))).toBe(false);
    expect(isElfFile(bytesOf({ magic: [0x7f, 0x45, 0x4c, 0x47] }))).toBe(false);
  });

  it("rejects input shorter than the magic", () => {
    expect(isElfFile(new Uint8Array([0x7f, 0x45]))).toBe(false);
  });
});

describe("isElf64", () => {
  it("detects 64-bit ELF files", () => {
    expect(isElf64(bytesOf())).toBe(true);
  });

  it("rejects 32-bit ELF files", () => {
    expect(isElf64(bytesOf({ elfClass: 1 }))).toBe(false);
  });
});

describe("isLittleEndian", () => {
  it("detects little-endian ELF files", () => {
    expect(isLittleEndian(bytesOf())).toBe(true);
  });

  it("rejects big-endian ELF files", () => {
    expect(isLittleEndian(bytesOf({ endian: 2 }))).toBe(false);
  });
});

describe("parseElfHeader", () => {
  it("reads fields correctly", () => {
    const l = layout(1);

    expect(parseElfHeader(bytesOf())).toEqual({
      endian: VALID_ELF.endian,
      type: VALID_ELF.type,
      machine: VALID_ELF.machine,
      entry: VALID_ELF.entry,
      phoff: BigInt(l.phoff),
      phentsize: PH_SIZE,
      phnum: 1,
      shoff: BigInt(l.shoff),
      shentsize: SH_SIZE,
      shnum: 3,
      shstrndx: 1,
    });
  });
});

describe("parseProgramHeaders", () => {
  it("reads a PT_LOAD header", () => {
    const l = layout(1);
    const [header] = parseProgramHeaders(bytesOf(), BigInt(l.phoff), PH_SIZE, 1);

    expect(header).toEqual({
      type: PT_LOAD,
      flags: 0b101,
      fileOffset: BigInt(l.segOff),
      vaddr: 0x80000000n,
      paddr: 0x80000000n,
      fileSize: BigInt(SEGMENT.length),
      memSize: BigInt(SEGMENT.length),
      align: 0x1000n,
    });
  });

  it("reads each header at a phentsize stride", () => {
    const l = layout(2);
    const headers = parseProgramHeaders(bytesOf({ phTypes: [PT_NOTE, PT_LOAD] }), BigInt(l.phoff), PH_SIZE, 2);

    expect(headers.map((h) => h.type)).toEqual([PT_NOTE, PT_LOAD]);
  });

  it("returns no headers when phnum is 0", () => {
    expect(parseProgramHeaders(bytesOf(), BigInt(EHDR_SIZE), PH_SIZE, 0)).toEqual([]);
  });
});

describe("parseSectionHeaders", () => {
  const l = layout(1);
  const headers = parseSectionHeaders(bytesOf(), BigInt(l.shoff), SH_SIZE, 3);

  it("reads every section header", () => {
    expect(headers.map((h) => h.type)).toEqual([0, SHT_STRTAB, SHT_SYMTAB]);
  });

  it("reads the null section as all zeros", () => {
    expect(headers[0]).toEqual({
      name: 0,
      type: 0,
      flags: 0n,
      addr: 0n,
      offset: 0n,
      size: 0n,
      link: 0,
      info: 0,
      addralign: 0n,
      entsize: 0n,
    });
  });

  it("reads symtab offset, size, link and entsize", () => {
    expect(headers[2]).toMatchObject({
      offset: BigInt(l.symOff),
      size: BigInt(l.symSize),
      link: 1,
      entsize: BigInt(SYM_SIZE),
    });
  });
});

describe("readNullTerminatedString", () => {
  const bytes = new TextEncoder().encode(STRTAB);

  it("reads up to the null terminator", () => {
    expect(readNullTerminatedString(bytes, 1)).toBe("_start");
    expect(readNullTerminatedString(bytes, 8)).toBe("tohost");
  });

  it("reads from the middle of a string", () => {
    expect(readNullTerminatedString(bytes, 4)).toBe("art");
  });

  it("returns an empty string at a null byte", () => {
    expect(readNullTerminatedString(bytes, 0)).toBe("");
  });

  it("reads to the end when there is no terminator", () => {
    expect(readNullTerminatedString(new TextEncoder().encode("abc"), 0)).toBe("abc");
  });

  it("is relative to a subarray's byteOffset", () => {
    expect(readNullTerminatedString(bytes.subarray(8), 0)).toBe("tohost");
  });
});

describe("parseSymbolTable", () => {
  const bytes = bytesOf();
  const l = layout(1);
  const symtab = parseSectionHeaders(bytes, BigInt(l.shoff), SH_SIZE, 3)[2];
  const symbols = parseSymbolTable(bytes, symtab, BigInt(l.strOff));

  it("maps symbol names to addresses", () => {
    expect(symbols.get("_start")).toBe(0x80000000n);
    expect(symbols.get("tohost")).toBe(0x80001000n);
  });

  it("skips the unnamed null symbol", () => {
    expect(symbols.has("")).toBe(false);
    expect(symbols.size).toBe(SYMBOLS.length);
  });
});

describe("loadElf", () => {
  it("returns the entry point, loadable segments and symbols", () => {
    const elf = loadElf(makeElf({ entry: 0x80000004n }));

    expect(elf.entry).toBe(0x80000004n);
    expect(elf.segments).toHaveLength(1);
    expect(elf.segments[0].vaddr).toBe(0x80000000n);
    expect([...new Uint8Array(elf.segments[0].data)]).toEqual(SEGMENT);
    expect(elf.symbols).toEqual(
      new Map([
        ["_start", 0x80000000n],
        ["tohost", 0x80001000n],
      ])
    );
  });

  it("only loads PT_LOAD segments", () => {
    expect(loadElf(makeElf({ phTypes: [PT_NOTE, PT_LOAD] })).segments).toHaveLength(1);
  });

  it("returns no symbols when there is no symbol table", () => {
    expect(loadElf(makeElf({ shnum: 0 })).symbols.size).toBe(0);
  });

  it("throws for wrong magic number", () => {
    expect(() => loadElf(makeElf({ magic: [0, 0, 0, 0] }))).toThrow(/not an ELF/);
  });

  it("throws for a file too small for a header", () => {
    expect(() => loadElf(makeElf().slice(0, 32))).toThrow(/too small/);
  });

  it("throws for 32-bit ELF", () => {
    expect(() => loadElf(makeElf({ elfClass: 1 }))).toThrow(/64-bit/);
  });

  it("throws for big-endian ELF", () => {
    expect(() => loadElf(makeElf({ endian: 2 }))).toThrow(/little-endian/);
  });

  it("throws for a non-RISC-V machine", () => {
    expect(() => loadElf(makeElf({ machine: 0x3e }))).toThrow(/machine/);
  });

  it("throws for a non-executable ELF type", () => {
    expect(() => loadElf(makeElf({ type: 1 }))).toThrow(/ELF type/);
  });

  it("throws when there are no loadable segments", () => {
    expect(() => loadElf(makeElf({ phTypes: [PT_NOTE] }))).toThrow(/loadable segments/);
  });

  it("throws for a program header table past the end of the file", () => {
    expect(() => loadElf(makeElf({ phnum: 10 }))).toThrow(/past end/);
  });
});
