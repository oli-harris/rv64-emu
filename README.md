# QEMU on a Web Browser? Combining JavaScript and WebAssembly

Third-year project, University of Manchester.

A RV64 ISA emulator that runs in the browser, built to study how far JavaScript and WebAssembly can go compared with QEMU.

## Milestones

| Stage | Description                                                         | Status      |
| ----- | ------------------------------------------------------------------- | ----------- |
| 1     | RV64IM, Zicsr, Zifencei in TypeScript using BigInt, with benchmarks | Complete ✅ |
| 2     | Replace BigInt with a custom 64-bit integer library                 | Planned     |
| 3     | A extension, M-mode, devices and a nommu Linux boot                 | Planned     |
| 4     | Configurable JIT, benchmarked one optimisation at a time            | Planned     |

## Goals

- Gain a deeper understanding of the RISC-V system architecture
- Learn how emulation and JIT compilation work
- Learn about WebAssembly
- Understand what happens behind the scenes to boot Linux
- Learn different benchmarking methodology

## Testing

The emulator is validated against the official [RISC-V testing suite](https://github.com/riscv/riscv-tests). Run `pnpm testinst <suite> [environment] [<test_name> ...]` to select individual or multiple tests.

## Benchmarks

Run benchmarks using `pnpm bench`.

Benchmarks are run using playwright on chromium, firefox and webkit.
