#!/bin/bash
set -e 

SELECTED_TESTS=(rv64ui rv64um)
TEST_DIR="test/riscv"

# Check if the RISC-V toolchain is installed
if ! command -v riscv64-unknown-elf-gcc > /dev/null 2>&1; then
    echo "Please install the RISC-V toolchain first."
    exit 1
fi

# Start at the root of the repository
cd "$(dirname -- "${BASH_SOURCE[0]}")/.."

# Clone the riscv-tests
if [ ! -d "riscv-tests" ]; then
    git clone https://github.com/riscv/riscv-tests
fi
cd riscv-tests
git submodule update --init --recursive

# Build the tests
autoconf
./configure --prefix=$PWD/target
make

cd isa
echo $PWD

# Copy each test suite .elf and .dump into own directory.
for suite in "${SELECTED_TESTS[@]}"; do
    mkdir -p "../../$TEST_DIR/$suite"
    for f in "$suite"-*; do
        case "$f" in
            *.dump) cp -n "$f" "../../$TEST_DIR/$suite/" ;;
            *.*) ;;
            *) cp -n "$f" "../../$TEST_DIR/$suite/$f.elf" ;;
        esac
    done
done
