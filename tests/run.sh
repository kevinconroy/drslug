#!/bin/sh
# every check that doesn't need a browser. Stops at the first problem.
cd "$(dirname "$0")" || exit 1
for t in chem.test.js cards.test.js table.test.js; do out=$(node $t) || exit 1; echo "$out" | tail -1; echo "$out" | tail -1 | grep -q OK || { echo "$out"; exit 1; }; done
for t in atoms.check.py more.check.py book.check.py; do out=$(python3 $t) || exit 1; echo "$out" | head -1; echo "$out" | grep -q '^bad {}' || { echo "$out"; exit 1; }; done
echo 'All good.'
