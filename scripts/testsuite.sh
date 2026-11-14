#!/bin/sh
# usage: testsuite.sh [suite ...] <env>
# runs every test for <env> in each given suite, or in all suites if none given

if [ $# -eq 0 ]; then
  echo "usage: $0 [suite ...] <env>" >&2
  exit 1
fi

eval env=\${$#} # last argument

if [ $# -eq 1 ]; then
  # all suites
  pattern="> rv64[a-z]+-$env-"
else
  suites=""
  while [ $# -gt 1 ]; do
    suites="$suites|$1"
    shift
  done
  suites=${suites#|}
  pattern="($suites) > [a-z0-9]+-$env-"
fi

# echo $pattern

pnpm vitest run isa --reporter=tree --hideSkippedTests -t "$pattern"
