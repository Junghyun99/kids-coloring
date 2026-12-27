#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/build.py
git diff --exit-code HEAD --stat -- index.html dist assets/manifest.json sw.js
python3 -m unittest discover -s tests -p 'test_*.py'
for test in benchmark smoke check_pwa check_progress check_gestures check_background check_tools check_feedback check_numbers check_pixels check_dots; do
  echo "Running $test"
  python3 "tests/$test.py"
done
