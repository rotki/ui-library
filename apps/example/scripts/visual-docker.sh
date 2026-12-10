#!/usr/bin/env bash
# Run the visual regression suite inside Playwright's pinned Docker image so
# the rendering environment (browser binary + system fonts + freetype + CPU
# arch) matches the one CI uses. This is the only way `toHaveScreenshot`
# baselines stay stable across contributor machines (Arch, macOS, etc.) and
# the Ubuntu runner.
#
# Usage:
#   bash scripts/visual-docker.sh                     # verify against committed baselines
#   bash scripts/visual-docker.sh --update-snapshots  # regenerate baselines
#
# Pass any extra Playwright CLI args after the script name; they're forwarded
# verbatim to `playwright test`.
#
# The container bind-mounts the entire monorepo so file edits are picked up
# on every run, but uses anonymous volumes to shadow each `node_modules/`
# directory — that keeps host install artefacts (potentially built for a
# different platform, e.g. macOS arm64) out of the linux x64 container, and
# lets pnpm install fresh inside.
set -euo pipefail

# Keep this in sync with `pnpm-workspace.yaml -> @playwright/test` so the
# image's bundled browser matches the test runner version.
PLAYWRIGHT_IMAGE="${PLAYWRIGHT_IMAGE:-mcr.microsoft.com/playwright:v1.65.1-noble}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"

if ! command -v docker >/dev/null 2>&1; then
  echo "error: docker is required to run visual regression tests." >&2
  echo "       install docker or use a contributor environment that has it." >&2
  exit 1
fi

# `--ipc=host` is recommended by Playwright to avoid Chrome OOMs in CI.
# `--network=host` lets the dev/preview server bind on the same loopback
# Playwright connects to without a separate compose stack.
#
# The image's Node is whatever Playwright ships (Node 26 from 1.65), which
# has no corepack and is outside the repo's `engines`. So the container
# bootstraps the `packageManager` pnpm with the image's npm, and pnpm installs
# the Node version in `.nvmrc`, matching CI's setup-node. Both go under
# `/tmp`, writable by the non-root `--user` below; the runtime is cached in
# `$CACHE_DIR/pnpm-home` between runs.
#
# `--user` keeps any files written into the bind-mounted repo (dist/,
# test-results/, playwright-report/, baselines, etc.) owned by the host user
# so subsequent local commands like `pnpm build` or `pnpm test:e2e` can
# rewrite them without sudo. With rootful Docker that is `$UID:$GID`. With
# rootless Docker the host user is uid 0 inside the container's user
# namespace, so `0:0` is the host user there; `$UID:$GID` would map to an
# unmapped subuid that cannot write the bind-mounted cache directories. We
# still need a writable $HOME for corepack/pnpm caches, so we point HOME at
# /tmp inside the container (the user-namespaced uid won't have /root or
# /home/pwuser).
#
# The `node_modules/` shadows and pnpm's store are host directories created
# here rather than anonymous volumes, because docker creates those root-owned
# and the non-root user above cannot write into them. Creating them from the
# host gets the invoking user's ownership, and keeping them out of the repo
# leaves the mounted tree untouched by the container's install. They persist
# between runs, so only the first run pays for a full download.
CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/rotki-ui-library-visual"
mkdir -p \
  "$CACHE_DIR/node_modules" \
  "$CACHE_DIR/example-node_modules" \
  "$CACHE_DIR/library-node_modules" \
  "$CACHE_DIR/pnpm-store" \
  "$CACHE_DIR/pnpm-home"

security_options="$(docker info --format '{{.SecurityOptions}}' 2>/dev/null || true)"
if [[ "$security_options" == *name=rootless* ]]; then
  CONTAINER_USER="0:0"
else
  CONTAINER_USER="$(id -u):$(id -g)"
fi

exec docker run --rm \
  --ipc=host \
  --network=host \
  --user "$CONTAINER_USER" \
  -v "$REPO_ROOT:/work" \
  -v "$CACHE_DIR/node_modules:/work/node_modules" \
  -v "$CACHE_DIR/example-node_modules:/work/apps/example/node_modules" \
  -v "$CACHE_DIR/library-node_modules:/work/packages/ui-library/node_modules" \
  -v "$CACHE_DIR/pnpm-store:/pnpm-store" \
  -v "$CACHE_DIR/pnpm-home:/tmp/pnpm-home" \
  -e HOME=/tmp \
  -e PNPM_HOME=/tmp/pnpm-home \
  -e PLAYWRIGHT_VISUAL=1 \
  -e CI="${CI:-}" \
  -w /work \
  "$PLAYWRIGHT_IMAGE" \
  bash -c "set -euo pipefail; pnpm_version=\$(node -p \"require('./package.json').packageManager.split('@')[1]\"); npm install --global --prefix /tmp/pnpm-bootstrap --silent \"pnpm@\$pnpm_version\"; export PATH=\$PNPM_HOME/bin:/tmp/pnpm-bootstrap/bin:\$PATH; pnpm runtime set node \"\$(cat .nvmrc)\" -g; echo \"node \$(node --version), pnpm \$(pnpm --version)\"; pnpm install --frozen-lockfile --store-dir /pnpm-store; pnpm --filter @rotki/ui-library build:prod >/dev/null; pnpm --filter example build:app >/dev/null; cd apps/example; pnpm exec playwright test e2e/visual $*"
