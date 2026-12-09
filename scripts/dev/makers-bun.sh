#!/usr/bin/env bash
set -euo pipefail

# Makers can bundle a Bun older than the repository's lockfile format.
toolchain=$(node -p "require('./package.json').packageManager")
if [[ ! "$toolchain" =~ ^bun@[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Expected an exact Bun version in packageManager: $toolchain" >&2
  exit 1
fi
case "$(uname -s):$(uname -m)" in
  Linux:x86_64) platform=linux-x64 ;;
  Linux:aarch64) platform=linux-aarch64 ;;
  *) echo 'Unsupported EdgeOne Makers build platform.' >&2; exit 1 ;;
esac

workdir=$(mktemp -d)
trap 'rm -rf -- "$workdir"' EXIT
package="@oven/bun-$platform"
npm install --prefix "$workdir" --no-audit --no-fund --ignore-scripts \
  --registry=https://registry.npmjs.org "$package@${toolchain#bun@}"
bin="$workdir/node_modules/$package/bin"
ln -s bun "$bin/bunx"
export PATH="$bin:$PATH"
"$bin/bun" --version
"$bin/bun" "$@"
