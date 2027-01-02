#!/bin/sh
# every check that doesn't need a browser. Stops at the first problem.
cd "$(dirname "$0")" || exit 1
for f in ../js/*.js; do node --check "$f" || exit 1; done && echo "every file reads as valid code"
for t in chem.test.js worked.test.js cards.test.js table.test.js coach.test.js chain.test.js review.test.js save.test.js ids.test.js links.test.js cloud.test.js paper.test.js maths.test.js sums.test.js exam.test.js match.test.js next.test.js paperform.test.js scenes.test.js mock.test.js push.test.js styles.test.js; do out=$(node $t) || { echo "$out"; exit 1; }; echo "$out" | tail -1; echo "$out" | tail -1 | grep -q OK || { echo "$out"; exit 1; }; done
for t in atoms.check.py more.check.py book.check.py thermo.check.py equil.check.py later.check.py middle.check.py; do out=$(python3 $t) || exit 1; echo "$out" | head -1; echo "$out" | grep -q '^bad {}' || { echo "$out"; exit 1; }; done
if python3 -c 'import mendeleev, rdkit' 2>/dev/null; then out=$(python3 catalog.check.py) || exit 1; echo "$out" | tail -1; echo "$out" | grep -q 'catalog answers OK' || { echo "$out"; exit 1; }; else echo 'Skipped catalog.check.py. To run it: pip install mendeleev rdkit'; fi
echo 'All good.'
