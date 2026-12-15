#!/usr/bin/env bash
set -euo pipefail
tag=${1:?release required}
[[ "$tag" =~ ^[a-f0-9]{16}$ ]] || exit 2
base=/opt/denghuo
cd "$base/releases/$tag"
exec 9>"$base/deploy.lock"
flock -n 9 || exit 3
sha256sum -c "denghuo-$tag.tar.gz.sha256"
tar -xzf "denghuo-$tag.tar.gz"
if [ ! -e "$base/runtime.env" ]; then
  (umask 077; printf 'SITE_URL=https://denghuo.weijia.asia\nADMIN_TOKEN=%s\n' "$(openssl rand -hex 32)" > "$base/runtime.env")
fi
ln -sfn "$base/runtime.env" deploy/runtime.env
export DENGHUO_EDGE_NETWORK=folio_default DENGHUO_PROXY_HOST=folio-caddy-1
docker network inspect "$DENGHUO_EDGE_NETWORK" >/dev/null
printf "%s\n" "*" "!server/" "!server/**" "!dist/" "!dist/**" "!deploy/" "!deploy/Dockerfile" "deploy/runtime.env" > .dockerignore
docker build -f deploy/Dockerfile -t "denghuo:$tag" .
compose(){
  DENGHUO_TAG="$1" docker compose -p denghuo -f "$base/releases/$1/deploy/compose.yaml" -f "$base/releases/$1/deploy/edge.yaml" up -d --no-build
}
check(){
  for i in {1..24}; do
    if curl -fsS -m 3 http://127.0.0.1:4174/api/health 2>/dev/null | grep -q '"ok":true' &&
       curl -fsS -m 3 http://127.0.0.1:4174/books/41 | grep 'https://denghuo.weijia.asia/books/41' >/dev/null;then return 0;fi
    sleep 2
  done
  return 1
}
old=$(cat "$base/current" 2>/dev/null || true)
if [[ -n "$old" ]];then
  cid=$(DENGHUO_TAG="$old" docker compose -p denghuo -f deploy/compose.yaml -f deploy/edge.yaml --env-file /dev/null ps -q denghuo)
  if [[ -n "$cid" ]];then docker exec "$cid" node server/start.mjs backup;fi
fi
if compose "$tag" && check;then
  printf '%s\n' "$tag" > "$base/current.tmp"
  mv "$base/current.tmp" "$base/current"
  echo "Healthy: $tag"
else
  echo "Failed: $tag" >&2
  if [[ -n "$old" ]];then compose "$old" && check;fi
  exit 1
fi
