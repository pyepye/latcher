#!/usr/bin/env bash
set -euo pipefail

tag="$1"
version="${tag#v}"

if ! git merge-base --is-ancestor HEAD origin/main; then
  echo "Tag $tag is not on main" >&2
  exit 1
fi

for manifest in packages/*/package.json; do
  package_version=$(node -p "require('./$manifest').version")
  if [ "$package_version" != "$version" ]; then
    echo "$manifest has version $package_version, tag $tag expects $version" >&2
    exit 1
  fi
done
