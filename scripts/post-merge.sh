#!/usr/bin/env bash
set -euo pipefail
expected_sha=${1:?Usage: bash scripts/post-merge.sh MERGED_SHA}
[[ "$(git rev-parse HEAD)" == "$expected_sha" ]] || { echo "Wrong checked-out commit" >&2; exit 1; }
bash scripts/ci.sh
[[ "$(git rev-parse HEAD)" == "$expected_sha" && -z $(git status --porcelain) ]] || { echo "Commit changed or tree dirty" >&2; exit 1; }
echo "Post-merge verification passed at $expected_sha; deployment not included."
