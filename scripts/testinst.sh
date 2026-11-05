#!/bin/sh
# usage: testinst.sh <suite> [test_name ...]
suite=$1
shift 

if [ -z "$suite" ]; then
  echo "usage: $0 <suite> [exact_name ...]" >&2
  exit 1
fi

if [ $# -eq 0 ]; then
  # match all names in suite
  pattern="$suite > "
else
  # join all test names
  names=""
  for name in "$@"; do
    names="$names|$suite-$name"
  done
  pattern="$suite > ($names)\$" 
fi

pnpm vitest run isa --reporter=tree --hideSkippedTests -t "$pattern"