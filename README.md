# QEMU on a Web Browser? Combining JavaScript and WebAssembly

Third-year project, University of Manchester.

A RV64 ISA emulator that runs in the browser, built to study how far JavaScript and WebAssembly can go compared with QEMU.

**[Try the live demo](https://oli-harris.github.io/rv64-emu/)**: step through programs, run the ISA tests and benchmark your browser.

## Milestones

| Stage | Description                                                         | Status      |
| ----- | ------------------------------------------------------------------- | ----------- |
| 1     | RV64IM, Zicsr, Zifencei in TypeScript using BigInt, with benchmarks | Complete ✅ |
| 2     | Replace BigInt with a custom 64-bit integer library                 | Planned     |
| 3     | A extension, M-mode, devices and a Linux boot                       | Planned     |
| 4     | Configurable JIT with WASM output                                   | Planned     |

## Goals

- Gain a deeper understanding of the RISC-V system architecture
- Learn how emulation and JIT compilation work
- Learn how WebAssembly works and when it beats Javascript
- Understand what happens behind the scenes to boot Linux
- Learn different benchmarking methods

## Getting started

Requires Node 22+ and pnpm.

```sh
pnpm install
pnpm dev
```

For benchmarks, install the browsers once with `pnpm exec playwright install`

## Testing

The emulator is validated against the official [RISC-V testing suite](https://github.com/riscv/riscv-tests). Run `pnpm testinst <suite> [environment] [<test_name> ...]` to select individual or multiple tests.

## Benchmarks

Run benchmarks using `pnpm bench`.

Benchmarks are run using playwright on chromium, firefox and webkit.
