#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
host=${DENGHUO_DEPLOY_HOST:?set DENGHUO_DEPLOY_HOST}
export LC_ALL=C
npm test
npm run package
sh tests/browser/run.sh
tag=$(cat release/current)
opts=(-o BatchMode=yes -o StrictHostKeyChecking=yes)
path=/opt/denghuo/releases/$tag
ssh "${opts[@]}" "$host" "umask 077; mkdir -p '$path'"
scp "${opts[@]}" "release/denghuo-$tag.tar.gz" "release/denghuo-$tag.tar.gz.sha256" "$host:$path/"
ssh "${opts[@]}" "$host" "bash -s -- $tag" < scripts/activate.sh
