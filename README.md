# FlexVault

Bitwarden-compatible self-hosted password manager. Fork of [NodeWarden](https://github.com/shuaiplus/nodewarden) with a Node.js self-hosted server that also runs in Docker, while keeping full Cloudflare Workers compatibility.

[中文](./README_ZH.md) · [Documentation](https://github.com/lj5645/FlexVault/wiki) · [Release Notes](./RELEASE_NOTES.md)

> **Disclaimer**
> This project is for learning and discussion purposes only. Please back up your vault regularly.
> This project is not affiliated with Bitwarden. Please do not report FlexVault issues to the official Bitwarden team.

---

## Highlights

- **Bitwarden-compatible API** — official desktop, mobile, browser-extension, and CLI clients
- **Web Vault** — TOTP, passkeys/WebAuthn, Send, generator, security reports, import/export
- **Three deployment modes** — Node.js, Docker, or Cloudflare Workers from the same codebase
- **No external services** — SQLite database and local file attachments
- **Real-time sync** — WebSocket notifications, including SignalR MessagePack clients
- **Scheduled backups** — WebDAV and S3-compatible destinations

---

## Quick start

Docker:

```bash
docker run -d \
  --name flexvault \
  -p 3000:3000 \
  -e JWT_SECRET=$(openssl rand -hex 32) \
  -v nodewarden-data:/app/data \
  --restart unless-stopped \
  registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:latest
```

Node.js:

```bash
git clone https://github.com/lj5645/FlexVault.git
cd FlexVault
npm ci
npm run build
cp .env.selfhosted.example .env   # then set JWT_SECRET
./start-selfhosted.sh             # or start-selfhosted.bat on Windows
```

Open `https://your-domain` (or `http://localhost:3000`) and create the admin account. Other machines require HTTPS because browsers only expose `crypto.subtle` in a secure context.

---

## Documentation

The full documentation is maintained in the [project wiki](https://github.com/lj5645/FlexVault/wiki), with every page in English and Chinese:

| Topic | Page |
|---|---|
| Overview and quick start | [Home](https://github.com/lj5645/FlexVault/wiki) |
| Features and tested clients | [Features](https://github.com/lj5645/FlexVault/wiki/Features) |
| Node.js, Docker, Compose, upgrades | [Deployment](https://github.com/lj5645/FlexVault/wiki/Deployment) |
| Environment variables | [Configuration](https://github.com/lj5645/FlexVault/wiki/Configuration) |
| nginx/Caddy, WebSocket, `TRUST_PROXY` | [Reverse Proxy and HTTPS](https://github.com/lj5645/FlexVault/wiki/Reverse-Proxy-and-HTTPS) |
| Hardening checklist and built-in protections | [Security](https://github.com/lj5645/FlexVault/wiki/Security) |
| Self-hosted runtime internals | [Architecture](https://github.com/lj5645/FlexVault/wiki/Architecture) |
| Local builds, CI images, versioning | [Build and Release](https://github.com/lj5645/FlexVault/wiki/Build-and-Release) |
| Common errors and troubleshooting | [FAQ](https://github.com/lj5645/FlexVault/wiki/FAQ) |
| Published versions and policy | [Release Notes](https://github.com/lj5645/FlexVault/wiki/Release-Notes) |

The complete bilingual release history lives in [RELEASE_NOTES.md](./RELEASE_NOTES.md).

---

## Security

This is a password vault. Before exposing it:

1. Generate a unique `JWT_SECRET` with `openssl rand -hex 32`.
2. Serve the Web Vault over HTTPS.
3. Set `TRUST_PROXY=1` only behind a proxy that overwrites `X-Forwarded-*`.
4. Keep `ALLOW_LEGACY_WS_QUERY_TOKEN=0`.
5. Back up `data/` and test restores.

See the [Security page](https://github.com/lj5645/FlexVault/wiki/Security) for the full checklist.

---

## License

LGPL-3.0

## Credits

- [NodeWarden](https://github.com/shuaiplus/nodewarden) — Upstream project
- [Bitwarden](https://bitwarden.com/) — Original design and clients
- [Vaultwarden](https://github.com/dani-garcia/vaultwarden) — Server implementation reference
- [Cloudflare Workers](https://workers.cloudflare.com/) — Serverless platform
