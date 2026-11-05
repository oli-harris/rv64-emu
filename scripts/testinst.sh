#!/bin/sh
# usage: testinst.sh <suite> [env] [test ...]
suite=$1
env=$2

if [ -z "$suite" ]; then
  echo "usage: $0 <suite> [env] [test ...]" >&2
  exit 1
fi

shift 2

if [ -z "$env" ]; then
  # whole suite
  pattern="$suite > "
elif [ $# -eq 0 ]; then
  # whole env
  pattern="$suite > $suite-$env-" 
else
  # exact tests
  names=""
  for name in "$@"; do
    names="$names|$suite-$env-$name"
  done
  names=${names#|}
  pattern="$suite > ($names)\$"
fi

pnpm vitest run isa --reporter=tree --hideSkippedTests -t "$pattern"