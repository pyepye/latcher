#!/usr/bin/env bash
set -euo pipefail

for script in "$@"; do
  if [ "$RUN_ALL" = "true" ]; then
    pnpm --recursive --no-bail --if-present run "$script"
  else
    pnpm --filter "...[origin/$BASE_REF]" --filter '!latcher' --no-bail --if-present run "$script"
  fi
done
