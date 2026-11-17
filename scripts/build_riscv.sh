#!/bin/bash
# Builds the riscv-tests ISA tests and benchmarks with a pinned toolchain.
set -e

step() { echo "==> $*"; }

# Pinned versions for reproducibility
RISCV_TESTS_COMMIT="3df703c"
GCC_VERSION="15.2.0-1"

SELECTED_TESTS="rv64ui rv64um"
SELECTED_BMARKS="median qsort rsort towers vvadd memcpy multiply dhrystone"

# Start at the root of the repository
cd "$(dirname -- "${BASH_SOURCE[0]}")/.."
ROOT="$PWD"
ISA="$ROOT/riscv-tests/isa"
BENCHMARKS="$ROOT/riscv-tests/benchmarks"
TEST_OUT="$ROOT/test/riscv"
BENCH_OUT="$ROOT/bench/riscv/rv64im"
TOOLCHAIN="$ROOT/toolchain"
HOST="$(uname -s)-$(uname -m)"

# === Download pinned toolchain from xpack === 
step "Building on $HOST"
case "$HOST" in
    Darwin-arm64)  PLATFORM=darwin-arm64; SHA=6588e8351455fad8aca37551f0e5a5543f3346bfa9a837cf03cbd3bdd4989f8f ;;
    Darwin-x86_64) PLATFORM=darwin-x64;   SHA=98e83f097b10163869dabffd58389ac8e4eb41bae0f67124569158655be593ea ;;
    Linux-x86_64)  PLATFORM=linux-x64;    SHA=aaaa8060c914851a3e5ee1ba82cc3d6f80972f90638a05c6e823a37557a33758 ;;
    Linux-aarch64) PLATFORM=linux-arm64;  SHA=4e60e2a54c16385e4e2476d08240f857495d5a61609d97e1ee49f72875a6ec1e ;;
    *) echo "Unsupported host: $HOST"; exit 1 ;;
esac

GCC_DIR="$TOOLCHAIN/xpack-riscv-none-elf-gcc-$GCC_VERSION"
if [ ! -d "$GCC_DIR" ]; then
    step "Downloading toolchain $GCC_VERSION ($PLATFORM)"
    TAR="xpack-riscv-none-elf-gcc-$GCC_VERSION-$PLATFORM.tar.gz"
    mkdir -p "$TOOLCHAIN"
    wget -q -O "$TOOLCHAIN/$TAR" \
        "https://github.com/xpack-dev-tools/riscv-none-elf-gcc-xpack/releases/download/v$GCC_VERSION/$TAR"
    cd "$TOOLCHAIN" 
    echo "$SHA  $TAR" | shasum -a 256 -c --status
    tar xzf "$TAR" 
    rm "$TAR"
    cd "$ROOT"
fi
PREFIX="$GCC_DIR/bin/riscv-none-elf-"
GCC="${PREFIX}gcc -save-temps -Wl,--no-warn-rwx-segments" # give objects stable names


# === Download the riscv-tests ===
step "Checking out riscv-tests $RISCV_TESTS_COMMIT"
if [ ! -d "riscv-tests" ]; then
    git clone -q https://github.com/riscv/riscv-tests
fi
git -C riscv-tests -c advice.detachedHead=false checkout -q "$RISCV_TESTS_COMMIT"
git -C riscv-tests submodule update -q --init --recursive


# === Build ISA tests ===
step "Building ISA tests: $SELECTED_TESTS"
make -s --no-print-directory -C "$ISA" XLEN=64 RISCV_PREFIX="$PREFIX" clean
make -s --no-print-directory -C "$ISA" XLEN=64 RISCV_PREFIX="$PREFIX" RISCV_GCC="$GCC" $SELECTED_TESTS
for suite in $SELECTED_TESTS; do
    rm -rf "$TEST_OUT/$suite"
    mkdir -p "$TEST_OUT/$suite"
    for f in "$ISA/$suite"-*; do
        name="$(basename "$f")"
        [[ "$name" == *.* ]] || cp "$f" "$TEST_OUT/$suite/$name"
    done
done


# === Build Benchmarks ===
step "Building benchmarks: $SELECTED_BMARKS"
mkdir -p "$BENCH_OUT"
rm -f "$BENCH_OUT"/*.riscv
make -s --no-print-directory -C "$BENCH_OUT" -f "$BENCHMARKS/Makefile" \
    src_dir="$BENCHMARKS" \
    RISCV_PREFIX="$PREFIX" \
    RISCV_GCC="$GCC" \
    RISCV_MARCH=rv64im_zicsr_zifencei \
    ABI=lp64 \
    bmarks="$SELECTED_BMARKS" \
    $(printf '%s.riscv ' $SELECTED_BMARKS)
rm -f "$BENCH_OUT"/*.i "$BENCH_OUT"/*.s "$BENCH_OUT"/*.o
step "Done"
