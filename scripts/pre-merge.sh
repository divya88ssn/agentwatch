#!/usr/bin/env bash
# Caller supplies exact independently reviewed commit SHA. No merge is performed.
set -euo pipefail
reviewed_sha=${1:?Usage: bash scripts/pre-merge.sh REVIEWED_SHA}
head_sha=$(git rev-parse HEAD)
[[ "$head_sha" == "$reviewed_sha" ]] || { echo "Stale review; current SHA is $head_sha" >&2; exit 1; }
[[ -z $(git status --porcelain) ]] || { echo "Dirty working tree; commit changes, then re-review" >&2; exit 1; }
bash scripts/ci.sh
[[ "$(git rev-parse HEAD)" == "$reviewed_sha" && -z $(git status --porcelain) ]] || { echo "Candidate changed during verification" >&2; exit 1; }
echo "Checks passed for $head_sha. Owner must decide whether to merge."
