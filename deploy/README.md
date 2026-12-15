# 灯火生产环境

域名 `denghuo.weijia.asia` 的 A 记录应指向 Folio 同一台服务器。Caddy 容器 `folio-caddy-1` 通过 `folio_default` 网络访问 `denghuo:4174`。宿主机仅监听 `127.0.0.1:4174`。

## 更新

在项目根目录执行，将 `deploy@example.com` 替换为已验证主机密钥且具有部署权限的 SSH 目标。

```bash
DENGHUO_DEPLOY_HOST=deploy@example.com ./scripts/deploy.sh
```

脚本测试、构建、打包并上传，服务器校验 SHA-256 后构建镜像。更新前备份 SQLite，健康检查失败时尝试切回上版。版本号在服务器的 `/opt/denghuo/current`。应用更新不会修改 DNS 和 Caddy。

首次配置已将 `deploy/Caddyfile.site` 安装到 Caddy 容器的 `/config/sites/denghuo.caddy`。若修改站点配置，先备份该文件，替换后在服务器执行以下命令。验证失败应恢复原文件。

```bash
docker exec folio-caddy-1 caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile &&
docker exec folio-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

## 验收与维护

```bash
curl -fsS https://denghuo.weijia.asia/api/health
curl -fsS https://denghuo.weijia.asia/books/41 | grep -F 'https://denghuo.weijia.asia/books/41'
curl -fsS https://folio.weijia.asia/api/health
```

审核入口为 `/#admin`，密钥保存在服务器 `/opt/denghuo/runtime.env`，权限应为 600。数据卷为 `denghuo_data`，备份在容器 `/data/backups`，与主库同机。可执行 `docker exec denghuo-denghuo-1 node server/start.mjs backup`，定期将备份安全复制到其他主机。

## 手动回滚

从服务器 `/opt/denghuo/releases` 选取已验证的版本号，在本机项目根目录执行。沿用当前数据卷，先确认旧版兼容当前数据库。

```bash
ssh deploy@example.com 'bash -s -- 旧版16位编号' < scripts/activate.sh
```

回滚后重复公网验收。
