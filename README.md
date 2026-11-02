# QEMU on a Web Browser? Combining JavaScript and WebAssembly

Third-year project, University of Manchester.

A RV64 ISA emulator that runs in the browser, built to study how far JavaScript and WebAssembly can go compared with QEMU.

## Milestones

| Stage | Description                                                       | Status      |
| ----- | ----------------------------------------------------------------- | ----------- |
| 1     | RV64IM, Zicsr, Zifencei in TypeScript (unprivileged tests)        | In progress |
| 2     | Port to Rust + WebAssembly with benchmarking suite                | Planned     |
| 3     | Priviliged archtiecture, A extension, M/S/U modes and Sv39 paging | Planned     |
| 4     | Implement WASM JIT compliation                                    | Planned     |
| 5     | Devices, SBI and a Linux kernel with busybox in browser           | Planned     |

## Goals

- Gain a deeper understanding of the RISC-V system architecture
- Learn how emulation and JIT compilation work
- Learn about WebAssembly
- Understand what happens behind the scenes to boot Linux
- Learn different benchmarking methodology

## Testing

The emulator is validated against the official [RISC-V testing suite](https://github.com/riscv/riscv-tests). Run `pnpm testinst <name>` for individual tests (e.g. `rv64ui-p-add`), or `pnpm testinsts <name>` to test multiple instructions (e.g. `rv64ui-p`).
