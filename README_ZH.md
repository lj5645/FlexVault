# FlexVault

Bitwarden 兼容的自托管密码管理器。基于 [NodeWarden](https://github.com/shuaiplus/nodewarden) 开发，提供可独立运行的 Node.js 自托管服务（也可用 Docker 运行），同时保持 Cloudflare Workers 部署模式完全兼容。

[English](./README.md) · [文档 Wiki](https://github.com/lj5645/FlexVault/wiki) · [更新记录](./RELEASE_NOTES.md)

> **免责声明**
> 本项目仅供学习与交流使用，请定期备份你的密码库。
> 本项目与 Bitwarden 官方无关，请不要向 Bitwarden 官方反馈 FlexVault 的问题。

---

## 主要特性

- **Bitwarden 兼容 API** — 官方桌面端、移动端、浏览器扩展和 CLI 客户端
- **Web Vault** — TOTP、通行密钥/WebAuthn、Send、生成器、安全报告、导入导出
- **三种部署方式** — 同一套代码支持 Node.js、Docker 和 Cloudflare Workers
- **无需外部服务** — SQLite 数据库和本地文件附件
- **实时同步** — WebSocket 通知，支持 SignalR MessagePack 客户端
- **定时备份** — WebDAV 和 S3 兼容存储

---

## 快速开始

Docker：

```bash
docker run -d \
  --name flexvault \
  -p 3000:3000 \
  -e JWT_SECRET=$(openssl rand -hex 32) \
  -v nodewarden-data:/app/data \
  --restart unless-stopped \
  registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:latest
```

Node.js：

```bash
git clone https://github.com/lj5645/FlexVault.git
cd FlexVault
npm ci
npm run build
cp .env.selfhosted.example .env   # 然后设置 JWT_SECRET
./start-selfhosted.sh             # Windows 使用 start-selfhosted.bat
```

打开 `https://你的域名`（或 `http://localhost:3000`）创建管理员账号。从其他机器访问必须使用 HTTPS，因为浏览器只在安全上下文中提供 `crypto.subtle`。

---

## 文档

完整文档维护在[项目 Wiki](https://github.com/lj5645/FlexVault/wiki)，每个页面均为中英双语：

| 主题 | 页面 |
|---|---|
| 概览与快速开始 | [首页](https://github.com/lj5645/FlexVault/wiki) |
| 功能与已测试客户端 | [功能特性](https://github.com/lj5645/FlexVault/wiki/Features) |
| Node.js、Docker、Compose、升级 | [部署](https://github.com/lj5645/FlexVault/wiki/Deployment) |
| 环境变量 | [配置](https://github.com/lj5645/FlexVault/wiki/Configuration) |
| nginx/Caddy、WebSocket、`TRUST_PROXY` | [反向代理与 HTTPS](https://github.com/lj5645/FlexVault/wiki/Reverse-Proxy-and-HTTPS) |
| 加固清单与内置防护 | [安全](https://github.com/lj5645/FlexVault/wiki/Security) |
| 自托管运行时内部实现 | [架构](https://github.com/lj5645/FlexVault/wiki/Architecture) |
| 本地构建、CI 镜像、版本号 | [构建与发布](https://github.com/lj5645/FlexVault/wiki/Build-and-Release) |
| 常见错误与排查 | [常见问题](https://github.com/lj5645/FlexVault/wiki/FAQ) |
| 已发布版本与规则 | [更新记录](https://github.com/lj5645/FlexVault/wiki/Release-Notes) |

完整的中英双语发布历史见 [RELEASE_NOTES.md](./RELEASE_NOTES.md)。

---

## 安全

这是密码库服务，对外暴露前请确认：

1. 用 `openssl rand -hex 32` 生成唯一的 `JWT_SECRET`。
2. 通过 HTTPS 提供 Web Vault。
3. 仅在会覆盖 `X-Forwarded-*` 的反向代理之后设置 `TRUST_PROXY=1`。
4. 保持 `ALLOW_LEGACY_WS_QUERY_TOKEN=0`。
5. 定期备份 `data/` 并验证恢复。

完整清单见[安全页面](https://github.com/lj5645/FlexVault/wiki/Security)。

---

## 开源协议

LGPL-3.0

## 致谢

- [NodeWarden](https://github.com/shuaiplus/nodewarden) — 上游项目
- [Bitwarden](https://bitwarden.com/) — 原始设计与客户端
- [Vaultwarden](https://github.com/dani-garcia/vaultwarden) — 服务端实现参考
- [Cloudflare Workers](https://workers.cloudflare.com/) — 无服务器平台
