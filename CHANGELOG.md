# 更新日志 / Changelog

本项目 (FlexVault) 的所有重要变更记录于此。

本仓库在 [NodeWarden](https://github.com/shuaiplus/nodewarden) 基础上新增了 Node.js 自托管部署能力，并保持与 Cloudflare Workers 部署模式完全兼容。

### 版本号约定（2026-12-01 起）

- 版本号取上游官方版本（如 `1.8.2`）加一位补丁号，格式 `X.Y.Z.N`，N 为本仓库在该上游版本之上的修改次数
- 每次本地修改或上游同步后需要出新镜像时，N 递增：`1.8.2.1` → `1.8.2.2` → …
- 上游升级到新版本时重置补丁号，如上游 `1.8.3` → 本仓库 `1.8.3.1`
- `package.json`、`package-lock.json`、`shared/app-version.ts`（页面底部显示与备份清单）与 Docker 镜像标签保持一致
- 此前使用的 `1.8.0.2`、`1.8.1`、`1.8.2`、`1.8.3`、`1.8.4`、`1.8.5` 为旧编号方式，不再沿用

### 安全加固（2026-12-01, 版本 `1.8.2.2`）

- 自托管全链路复核（同步上游 v1.8.2 后）：注册 → 登录 → `/api/sync` → 新建文件夹 → user key id 回填全部通过；`UserDecryption.UserKeyId` 正确下发；未授权访问 401、连续 10 次失败登录后 429、无 Origin 注册 403、静态资源穿越 403、CSP / X-Frame-Options / nosniff / X-Robots-Tag 均生效
- 拒绝文档占位 `JWT_SECRET`：示例值 `your-secure-jwt-secret-at-least-32-characters-long` 长度达标、能通过原有校验，原样复制部署会让所有实例共用公开密钥；现在启动直接报错并提示 `openssl rand -hex 32`
- 新增 `Strict-Transport-Security: max-age=31536000`，仅在请求为 HTTPS（含可信反代的 `X-Forwarded-Proto`）时返回，纯 HTTP 部署不受影响
- `TRUST_PROXY=1` 时启动打印警告，提醒反向代理必须覆盖 `X-Forwarded-*`，否则客户端可伪造 IP 与 Origin
- 自托管内存缓存增加上限（256 条 + 过期清理），修复 `/api/sync` 缓存随每次修订无限增长导致的常驻内存泄漏
- `docker-compose.selfhosted.yml` 增加 `no-new-privileges` 与 `cap_drop: ALL`
- 新增 2 个测试（HSTS 仅 HTTPS 下发、占位密钥被拒），自托管测试 27 例通过；`tsc`、前端构建、其余测试组均通过

### 发布（2026-12-01, 镜像 `1.8.2.1`）

- 按新版本号约定重新构建：`package.json`、`package-lock.json`、`shared/app-version.ts` 统一为 `1.8.2.1`
- GitHub Actions 运行 [46675757307](https://github.com/lj5645/FlexVault/actions/runs/46675757307) 全部通过：`build (amd64)`、`build (arm64)`、`merge`、`verify-image`
- 推送阿里云 ACR：`flexvault:latest`、`flexvault:1.8.2.1`，多架构 manifest digest `sha256:82e683499c579f4584018dd199658dc17dae108b3428b19396ae87ed6e40c7ee`
- 拉取命令：`docker pull registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:1.8.2.1`

### 发布（2026-12-01, 镜像 `1.8.5`）

- GitHub Actions 运行 [46672517405](https://github.com/lj5645/FlexVault/actions/runs/46672517405) 全部通过：`build (amd64)`、`build (arm64)`、`merge`、`verify-image`
- 推送阿里云 ACR：`flexvault:latest`、`flexvault:1.8.5`，多架构 manifest digest `sha256:cf8ad0b0fc7fcd04032ab6ad1f8fde960bfc6ddcb881b66c02fc95938b95df62`（amd64 `5fb8b75`、arm64 `8749b00`）
- 拉取命令：`docker pull registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:1.8.5`
- 该标签为旧编号方式产生的过渡镜像，已废弃，保留在仓库中不再更新；后续版本统一使用 `X.Y.Z.N` 编号

### 同步上游（2026-12-01, 合并 `954bd05`）

- 合并上游 5 个提交（对应 NodeWarden v1.8.2「Nested Folders and Bitwarden 2026.11 Compatibility Fixes」）：
  - `d8f9ee1` 兼容 Bitwarden Browser 2026.11 的整秒 revision：客户端把 revision 向下取整到秒时仍可保存编辑，精确时间戳请求保留原有冲突检测（`webapp/src/lib/api/vault.ts`、`useVaultSendActions.ts`）
  - `a09b8c5` 附件删除响应统一为单一形状（移除重复的 PascalCase 字段，`src/handlers/attachments.ts`）
  - `b362a5d` 全量更新 cipher 时清空被省略的 folder（`src/handlers/ciphers.ts`）
  - `954bd05` Web Vault 保留含「加密空字段」的条目：重构 `decrypt-cipher.ts`，把解密/字段合并逻辑从 `vault-decrypt.ts` 收拢，避免未命名自定义字段与加密空值被误删
  - `a95df3a` 版本号升至 `1.8.2`（`package.json`、`shared/app-version.ts`），并更新 RELEASE_NOTES.md
- 冲突处理：本次无冲突，`package.json` 自动合并上游版本号，本地 `undici: 8.12.3`、`uuid: 11.1.1` override 与全部自托管依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws` 等）保持不变
- 自托管代码零改动：`src/selfhosted/`、`src/selfhosted/*` 与 README 均未涉及本次上游变更
- 验证通过：`npm ci`（npm 10.9.8，0 vulnerabilities）、`tsc -p tsconfig.selfhosted.json --noEmit`、前端构建（1.27s）、自托管测试 25 例、vault-compatibility 20 / config 1 / web-crypto 4 / notifications 5 / webauthn 3 全部通过、冒烟测试 `/`、`/api/config`、`/api/version`、`/vault`、`/robots.txt` 均 200
- 说明：`/api/version` 返回 `2026.6.0`（Bitwarden Server 兼容版本），与 `package.json` 的 `1.8.2` 是不同含义的版本号

### 发布（2026-11-18, 镜像 `1.8.4`）

- `docker.yml` 支持选择推送目标（`target`: `aliyun` / `ghcr`，默认 `aliyun`），GitHub Container Registry 使用内置 `GITHUB_TOKEN`（`packages: write`）
- GitHub Actions 运行 [44225740712](https://github.com/lj5645/FlexVault/actions/runs/44225740712) 全部通过：`build (amd64)`、`build (arm64)`、`merge`、`verify-image`
- 推送 GHCR：`ghcr.io/lj5645/flexvault:latest`、`ghcr.io/lj5645/flexvault:1.8.4`，多架构 manifest digest `sha256:513de5e4a288be13251deaa730a69100946ac8dff0914c8ddf5793ebde7f1934`
- 拉取命令：`docker pull ghcr.io/lj5645/flexvault:1.8.4`
- 阿里云 ACR 凭据（`ALIYUN_PASSWORD`）重置后，运行 [44226506889](https://github.com/lj5645/FlexVault/actions/runs/44226506889) 推送成功：`flexvault:latest`、`flexvault:1.8.4`，digest 与 GHCR 一致
- 拉取命令：`docker pull registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:1.8.4`

### 同步上游（2026-11-18, 合并 `29c2de8`）

- 合并上游 6 个提交：文件夹创建与嵌套（`VaultSidebar`/`VaultDialogs`/`VaultPage` 与新增 `webapp/src/lib/folder-tree.ts`、`vault.css`、11 个语言包文案）、Bitwarden 客户端 user key id 回填（`/api/accounts/key-management/user-key-id` 写一次存 `users.user_key_id`，`/api/sync` 以 `UserDecryption.UserKeyId` 返回，含并发回填安全处理）、Bitwarden Desktop Windows 原生 passkey、undici 安全更新
- 冲突处理：`package.json` / `package-lock.json` 仅 `undici` override 一处冲突，保留本地较新的 `8.12.3`（上游为 8.12.2）；自托管依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws` 及类型包）与 `uuid: 11.1.1` 全部保留
- 数据库：新增 `users.user_key_id` 列（`migrations/0001_init.sql` 与运行时 `storage-schema.ts` 同步），自托管 SQLite 通过 `ALTER TABLE` 自动补列，重复列错误已被忽略，存量库可直接升级
- 自托管代码零改动：`src/selfhosted/` 与 README 均未涉及本次上游变更
- 验证通过：`npm ci`（npm 10.9.8）、`tsc -p tsconfig.selfhosted.json --noEmit`、前端构建（1.05s）、自托管测试 25 例、config 1 / vault-compatibility 20 / web-crypto 4 / notifications 5 / webauthn 3 全部通过、冒烟测试 `/`、`/api/config`、`/vault`、`/robots.txt` 均 200 且带 `X-Robots-Tag`
- 已知上游问题：`package.json` 新增的 `test:folder-tree` 脚本指向不存在的 `scripts/folder-tree.test.ts`（上游未提交该文件），`npm run test:folder-tree` 会报找不到文件；CI 未引用此脚本，不影响构建与自托管

### 修复（2026-11-01, commit `be8f1c9`、`f73b3f7`）

- 修复 `NotificationsHubStub.fetch()` 收到 `Request` 对象时抛 `Invalid URL` 的问题（`Request.toString()` 返回 `[object Request]`，与 `createAssetsHandler` 历史 bug 同型）：改用与 `BackupTransferRunnerStub` 一致的解析方式（string / URL / Request 三种输入），并移除永不可达的完整 URL 兜底路径分支
- 自托管 Web Vault 的 HTML 与 robots.txt 响应补充 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` 头（`addSearchIndexHeaders` 定义于 `env.ts`），与 Workers 入口行为一致
- 自托管模式支持 `/notifications/anonymous-hub` WebSocket（设备审批推送）：HTTP upgrade 事件按路径分发（`noServer` 模式），匿名连接经 `validateAnonymousAuthRequest` 校验 auth request 未过期后按 authRequestId 组织，`/internal/auth-request-response` 端点真正广播 `AuthRequestResponseRecieved`（此前返回 204 静默跳过导致审批结果无法实时推送）
- 自托管 WebSocket hub 支持 SignalR MessagePack 协议：握手时记录客户端声明的协议，推送按连接协议编码（JSON 文本帧 / MessagePack 二进制帧，含 varint 长度前缀），握手后的二进制帧回显对齐上游 Durable Object 行为（此前 MessagePack 客户端只能完成握手、无法解析推送帧）
- `consumeWsConnectionToken` / `storeWsConnectionToken` 的过期判断由 `<` 改为 `<=`，与上游 Durable Object 对齐
- push relay 网络或 HTTP 失败后退避 5 分钟（`push-relay.ts` 模块内状态，四个入口短路），缓解离线自托管环境下每次密码库通知都触发 5 秒超时加错误日志的问题
- 新增 7 个测试用例（stub Request 对象回归、anonymous-hub 校验/广播、MessagePack 二进制帧、X-Robots-Tag），自托管测试组 25 例、全部测试组 58 例通过

### 发布（2026-11-01, 镜像 `1.8.3`）

- GitHub Actions 运行 [41288887620](https://github.com/lj5645/FlexVault/actions/runs/41288887620) 全部通过：`build (amd64)`、`build (arm64)` 原生构建 + `merge` 合并多架构 manifest + `verify-image` 容器冒烟测试
- 推送阿里云 ACR：`flexvault:latest`、`flexvault:1.8.3`，多架构 manifest digest `sha256:a702ce6a4f8fd29335234999fabcf7395797a87315b8cefcde1877f9100f151b`（amd64 `d319593`、arm64 `82eb653`）
- 拉取命令：`docker pull registry.cn-guangzhou.aliyuncs.com/myskyts/flexvault:1.8.3`

### 同步上游（2026-11-01, commit `db9a4dd`）
- 合并上游提交 `fbc0e65`「fix(tooling): require patched Node.js security releases (#415)」，仅涉及工具链与依赖：
  - `engines.node` 调整为 `^22.23.4 || ^24.22.1 || ^26.12.1`，`.node-version` 升至 `24.22.1`
  - `@cloudflare/workers-types` 升至 `^5.20261001.1`（主版本升级，与 wrangler 的 peer 要求一致）
  - `sharp` override 升至 `0.35.5`，`vite` 升至 `^8.3.3`
  - `security-extra.yml`、`sync-global-domains.yml` 的 Node 版本固定为 `22.23.4`
- 冲突处理：package.json 仅一处冲突，保留本地 `uuid: 11.1.1` override（上游无此条），其余采纳上游；自托管依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws`、`@types/node-cron`、`@types/ws`）全部保留，README 未受影响
- 用 npm 10.9.8 重新生成 lock；验证通过：`npm ci`、`tsc -p tsconfig.selfhosted.json --noEmit`、前端构建、5 组测试（51 用例）、自托管冒烟测试（`/`、`/api/config`、SPA 回退均 200）
- 说明：workers-types 升至 v5 后，`.npmrc` 的 `legacy-peer-deps` 已非必需，暂保留作为兜底

### 同步上游（2026-10-09, commit `5148fb0`）
- 合并上游 NodeWarden v1.8.1（9 个提交）：认证可靠性改进（`password-verifier` 模块、auth 服务加固）、密码库字段保留与 cipher 兼容性对齐、Web Vault 迁移至 Tailwind CSS 4（移除易受攻击的 braces 依赖，构建耗时 35s → 2s）、zh-TW 台湾本地化术语、Node.js 版本要求更新（`^22.19.0 || >=24.11.0`）、Bitwarden 全球域名规则同步、新增 vault-compatibility 测试（20 用例）
- 冲突处理：package.json 采纳上游 Tailwind 4 技术栈（`@tailwindcss/vite`，移除 autoprefixer/postcss）及依赖版本，保留自托管依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws`、`@types/node-cron`、`@types/ws`）；README 无冲突，FlexVault 内容保持不变

### 修复（2026-10-09, commit `8dd1b56`）
- 修复 `npm ci` 因 wrangler 4.146+ 要求 `@cloudflare/workers-types@^5`（peerOptional）而失败的问题：新增 `.npmrc`（`legacy-peer-deps=true`）并在 `Dockerfile.selfhosted` 中复制该文件进镜像；workers-types 为纯类型包，跳过该校验无运行时影响（上游声明 v4 不变）
- 用 npm 10.9.8（与 Docker node:22-alpine 一致）重新生成 package-lock.json

### 同步上游（2026-09-27, commit `a2a7b54`）
- 合并上游 nodewarden main（v1.8.0 后 25 个提交，上游 force push 重写历史）：sharp 0.35.4、browserslist 4.28.7 等 overrides 更新，备份列表容器宽度回流、列表工具栏换行、重复组索引唯一性、主题品牌色 token 化等 CSS/UX 修复，新增 RELEASE_NOTES.md
- 冲突处理：README.md / README_ZH.md 保留 FlexVault 本地版本；package.json 合并上游 overrides 并保留自托管依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws`）
- 重新生成 package-lock.json 对齐新 overrides

### 修复（2026-09-27, commit `7ce1b0a`）
- 修复自托管 Web Vault 返回 500 的问题：`src/selfhosted/env.ts` 中 `createAssetsHandler` 对 `Request` 对象调用 `input.toString()` 得到 `[object Request]` 导致 `Invalid URL`，改为读取 `input.url`（该问题自首个自托管提交即存在，设置 `FRONTEND_PATH` 后必现）

### 修复（2026-09-07, commit `4fe653d`）
- 修复 GitHub Actions 构建 Docker 镜像推送到阿里云 ACR 失败的问题，错误信息 `denied: unknown manifest class for application/vnd.oci.empty.v1+json`
- 原因：`docker/build-push-action@v5` 默认启用 provenance 和 SBOM attestation，生成的 OCI empty manifest（`application/vnd.oci.empty.v1+json`）不被阿里云 ACR 支持
- 修复：在 `docker.yml` 中添加 `provenance: false` 和 `sbom: false` 禁用 attestation 生成

## [1.8.0] - 2026-08-31

> 对应 commit: `d3098ae`(2026-08-29 上游快照) → `5c7adf1`(2026-08-31 合并) → `6400fc9`(2026-08-31 适配) → `c0e2862` → `61014f7` → `47e56ea` → `c4766f9`

### 同步上游 v1.7.4 → v1.8.0 主要功能
- WebSocket 连接令牌（一次性、签名、60 秒 TTL），替代原来直接在 URL 携带 access JWT 的方式
- SSH Key 生成器
- WebAuthn 移动端 Connector 与桌面端 Connector（`/webauthn-connector.html`、`/webauthn-mobile-connector.html`）
- Yubico OTP 服务端配置（`src/services/yubico-config.ts`）
- Cipher 全量更新时清空被省略的可空字段（修复陈旧加密 notes 被回滚的问题）
- Config 响应独立模块（`src/config-response.ts`）
- Web Vault 可见性控制（`src/web-vault-visibility.ts`）
- 新增多个测试脚本（config-compatibility、notifications-security、web-crypto-availability、webauthn-connector 等）

### 新增（2026-08-31 00:26, commit `6400fc9`）
- 同步上游 NodeWarden v1.8.0（对应 Bitwarden Server 2026.6.0）
- 自托管 `NotificationsHubStub` 新增 `/internal/ws-token` 与 `/internal/ws-token/consume` 内部端点，对齐上游 WebSocket 连接令牌签发/消费安全机制
- 自托管 WebSocket 升级流程支持 `?id=<connectionToken>` 一次性令牌认证，同时保留 `?access_token=` 旧方式向后兼容

### 变更（2026-08-31 00:26, commit `6400fc9`）
- 更新 `src/selfhosted/websocket.ts`，`NotificationsHubServer` 新增 `wsConnectionTokens` 存储与 `storeWsConnectionToken` / `consumeWsConnectionToken` 方法，承载上游 Durable Object 的令牌存储职责

### 修复（2026-08-31 00:32, commit `c0e2862`）
- 修复自托管模式下 `/notifications/hub/negotiate` 返回 500 的问题（上游新增 WebSocket 连接令牌机制后，`NotificationsHubStub` 未实现 `/internal/ws-token` 端点导致 `issueWebSocketConnectionToken` 抛错）
- 修复 `cloudflare-workers-loader.mjs` 硬编码绝对路径 `file:///d:/Exp/nodewarden/...` 导致 Docker 容器内运行时找不到 stub 文件的问题，改用 `import.meta.url` 相对解析

### 修复（2026-08-31 00:39, commit `61014f7`）
- 修复 `SQLiteD1Adapter.dump()` 返回 JSON 文本而非 SQLite 二进制数据库内容的问题，改为直接读取数据库文件
- 修复 `FileSystemR2Adapter.validatePath()` 路径前缀边界问题（`/app/data/attachments-evil` 会被 `startsWith('/app/data/attachments')` 误判为合法），改为 `startsWith(basePath + path.sep)`
- 修复 `SQLiteD1Adapter.batch()` 用 `(ps as any)['sql']` 绕过 private 访问私有字段的问题，将 `sql`/`values` 改为 readonly 公开字段并增加 `instanceof` 类型检查
- 修复 `startServer()` 的 shutdown 流程未 `await server.close()` 直接 `process.exit(0)` 导致在途请求被强制中断的问题，改为优雅关闭并加 10 秒超时兜底
- 修复 `NotificationsHubServer.storeWsConnectionToken()` 仅在 token 数量超过 1000 时才清理过期条目的问题，改为基于时间间隔（每 60 秒最多一次）的主动清理
- 修复 `cache-polyfill.ts` 的 `Cache.put()` 方法缺少 `return` 语句的问题（虽不影响功能，但不符合 Cache API 规范）

### 变更（2026-08-31 00:48, commit `47e56ea`）
- 禁用 Dependabot PR 创建（`.github/dependabot.yml` 中 `open-pull-requests-limit` 设为 0），防止 Dependabot 自动创建依赖更新分支

### 修复（2026-08-31 00:57, commit `c4766f9`）
- 修复 `SelfHostedEnv` 缺少 `HIDE_WEB_VAULT` 字段导致 `isWebVaultHidden()` 永远返回 false 的问题，现在自托管模式支持通过环境变量 `HIDE_WEB_VAULT=1` 隐藏 Web Vault
- 修复 `NotificationsHubStub` 缺少 `/internal/auth-request-response` 端点导致 `notifyAuthRequestResponse()` 收到 404 并打印错误日志的问题，返回 204 静默跳过（自托管模式不支持 anonymous-auth-request WebSocket 连接）
- 清理 `SelfHostedEnv` 中上游 `Env` 接口不存在的多余字段：`TOTP_SECRET`、`YUBICO_CLIENT_ID`、`YUBICO_SECRET_KEY`、`globalSettings__yubico__clientId`、`globalSettings__yubico__key`（Yubico clientId/key 从数据库 `app_config` 表读取，TOTP secret 是每用户字段存在数据库中，均非环境变量）
- 修复 `SQLiteD1Adapter` 缺少 `busy_timeout` 配置导致并发写入时抛出 `SQLITE_BUSY` 错误的问题，设置 5 秒等待超时
- 修复 `SQLiteD1Adapter` 未显式启用 WAL 模式的问题，WAL 模式允许并发读取不阻塞写入
- 修复 `SQLiteD1Adapter.close()` 方法未调用 `this.db.close()` 的问题，之前只返回 undefined，现在正确关闭数据库连接
- 修复 `index.ts` 的 shutdown 流程未关闭数据库连接的问题，现在在关闭 HTTP 服务器前先关闭数据库

## [1.7.4] - 2026-07-13

> 对应 commit: `d51fbc6`(2026-07-13 03:34 同步) → `ad4ccdb`(2026-07-13 08:32 Docker 修复) → `89fe9b9`(2026-07-13 08:40 lock 修复)

### 同步上游 v1.7.2 → v1.7.4 主要功能
- 密码生成器（Password Generator）功能
- 密码安全扫描（Password Security）与报告
- 重复密码项检测与去重
- Fill-assist 自动填充助手
- 新增多语言：德语、法语、意大利语、瑞典语、芬兰语
- WebAuthn / FIDO2 直接解锁与 origins 配置改进
- 移动端设置 UI 与导航布局优化
- 修复意外会话登出问题
- 修复 admin / wipe-device 操作需要主密码验证
- 修复备份目标 URL 检查中 IPv6 loopback 拦截
- 离线模式提示

### 新增（2026-07-13 03:34, commit `d51fbc6`）
- 同步上游 NodeWarden v1.7.4（对应 Bitwarden Server 2026.4.1）
- 新增 `BackupTransferRunnerStub`，在自托管模式下作为 Cloudflare Durable Object `BACKUP_TRANSFER_RUNNER` 的占位实现
- 新增 `cloudflare:workers` 模块的 Node.js ESM Loader，使上游代码无需改动即可在 Node.js 中运行
- 新增 `cloudflare-workers-stub.mjs`，提供 `DurableObject` 与 `waitUntil` 的空实现

### 变更（2026-07-13 03:34, commit `d51fbc6`）
- 更新 `package.json`，补充自托管模式依赖（`@libsql/client`、`dotenv`、`node-cron`、`ws` 等）以及对应类型声明
- 更新 `Dockerfile.selfhosted`，启动命令增加 `--loader src/selfhosted/cloudflare-workers-loader.mjs` 参数
- 更新 `src/selfhosted/env.ts`，`SelfHostedEnv` 接口补充 `BACKUP_TRANSFER_RUNNER`、`ATTACHMENTS_KV`、`WEBAUTHN_*`、`YUBICO_*` 等字段以匹配上游 `Env` 类型
- 更新 `tsconfig.selfhosted.json`，使用 `module: ESNext` + `moduleResolution: Bundler` 以兼容 TypeScript 6.0 并支持 tsx 运行
- 更新 `src/selfhosted/index.ts`，`applyCors` 调用增加 `env` 参数以匹配上游签名变更

### 修复（2026-07-13 03:34, commit `d51fbc6`）
- 修复 `caches.default` 在 Node.js 自托管模式下未定义的问题，新增 `default` getter 返回默认 Cache 实例
- 修复 `BackupTransferRunnerStub` 在定时任务调用时抛出错误导致日志噪音的问题，对 `/internal/run-scheduled-backups` 路径返回 409 让调用方静默跳过

### Docker 修复（2026-07-13 08:32, commit `ad4ccdb`）
- 修复 `package-lock.json` 与 `package.json` 不同步导致 Docker 构建 `npm ci` 失败的问题
- 修复 Docker 镜像 Node.js 版本过低（v20）导致 `miniflare`、`undici`、`wrangler` 等依赖触发 EBADENGINE 警告的问题，升级 `Dockerfile.selfhosted` 基础镜像至 `node:22-alpine`

### Docker 修复（2026-07-13 08:40, commit `89fe9b9`）
- 修复 `package-lock.json` 在 Docker 容器内（npm 10.9.8）仍报 missing 包的问题，使用 npm 10.9.8 重新生成 lock 文件以确保与 Docker 环境完全一致

## [1.7.1] - 2026-06-26

> 对应 commit: `c154565`(2026-06-26 00:08 合并上游) → `18bbc70`(2026-06-26 00:27 适配自托管) → `27f4a19`(2026-06-26 00:46 创建 CHANGELOG)

### 同步上游（2026-06-26 00:08, commit `c154565`）
- Merge remote-tracking branch 'upstream/main'，同步 NodeWarden v1.7.1 全部功能（对应 Bitwarden Server 2026.4.1）
- 主要新功能：
  - SSH Key 支持与指纹规范化
  - Import / Export（Bitwarden JSON / 加密 JSON / ZIP / NodeWarden JSON）
  - TOTP 双因素认证及恢复码
  - 备份中心（远程备份、定时备份、恢复）
  - WebAuthn / Passkey 支持
  - 国际化（中英文等）
  - 公开 Send（文本 / 文件）
  - 设备管理与登录通知

### 自托管适配（2026-06-26 00:27, commit `18bbc70`）
- 同步上游 v1.7.1 后适配自托管模式，所有核心 API（注册、登录、同步、附件、WebSocket）均测试通过
- 新增 `src/selfhosted/backup-transfer-stub.ts`（31 行），`BackupTransferRunnerStub` 作为 Cloudflare Durable Object `BACKUP_TRANSFER_RUNNER` 的占位实现
- 新增 `src/selfhosted/cloudflare-workers-loader.mjs`（15 行），Node.js ESM Loader，使上游代码无需改动即可在 Node.js 中 import `cloudflare:workers` 模块
- 新增 `src/selfhosted/cloudflare-workers-stub.mjs`（12 行），提供 `DurableObject` 基类与 `waitUntil` 的空实现
- 更新 `Dockerfile.selfhosted`，启动命令增加 `--loader src/selfhosted/cloudflare-workers-loader.mjs` 参数
- 更新 `package.json`，补充自托管模式依赖

### 文档（2026-06-26 00:46, commit `27f4a19`）
- 创建 `CHANGELOG.md`，开始记录项目所有变更

## [1.4.1] - 2026-04-27

> 对应 commit: `f63c1be`

### 新增（2026-04-27 07:47, commit `f63c1be`）
- 新增 `.github/workflows/docker.yml`（52 行），手动触发的 GitHub Actions 工作流，支持 `linux/amd64` 和 `linux/arm64` 双平台 Docker 镜像构建并推送到阿里云 ACR（`registry.cn-guangzhou.aliyuncs.com/myskyts`）
- 更新 `README.md` 和 `README_EN.md`，添加阿里云镜像拉取说明

## [1.4.0] - 2026-04-02

> 对应 commit: `3d3ef87`

### 新增（2026-04-02 06:47, commit `3d3ef87`）
- **完成 Cloudflare Workers → Node.js 自托管适配**，支持 Cloudflare Workers 和 Node.js 双部署模式
- 新增 `src/selfhosted/` 目录，包含 8 个核心适配文件：
  - `src/selfhosted/database.ts`（159 行）— SQLite D1 适配器，基于 `@libsql/client`，实现 D1 兼容 API（`prepare`、`batch`、`dump`、`exec`）
  - `src/selfhosted/storage.ts`（375 行）— 文件系统 R2 适配器，实现 R2 兼容 API（`put`、`get`、`delete`、`list`、`head`），支持路径遍历防护
  - `src/selfhosted/websocket.ts`（341 行）— WebSocket 通知服务，替代 Cloudflare Durable Object，实现 SignalR 协议兼容的消息广播
  - `src/selfhosted/cache-polyfill.ts`（45 行）— `caches.default` 与 `caches.open` 的 Node.js polyfill，实现 Cache API（`match`、`put`、`delete`）
  - `src/selfhosted/env.ts`（162 行）— 环境变量配置加载器，`SelfHostedEnv` 接口与 `createEnv()` 工厂函数
  - `src/selfhosted/index.ts`（222 行）— HTTP 服务器入口，`http.createServer` + 路由分发 + 静态资源服务
  - `src/selfhosted/types.ts`（18 行）— 自托管专用类型定义
  - `src/selfhosted/global-types.d.ts`（11 行）— 全局类型声明
- 新增 `Dockerfile.selfhosted`（35 行），基于 `node:20-alpine`（后升级为 `node:22-alpine`）的 Docker 镜像配置
- 新增 `docker-compose.selfhosted.yml`（28 行），Docker Compose 编排配置
- 新增 `.env.selfhosted.example`（23 行），环境变量示例文件
- 新增 `tsconfig.selfhosted.json`（29 行），TypeScript 编译配置
- 新增 `selfhosted.package.json`（36 行），自托管独立包配置
- 新增 `start-selfhosted.bat`（24 行）和 `start-selfhosted.sh`（21 行），Windows/Linux 启动脚本
- 新增 `migrations/0001_init.sql`（217 行），初始数据库迁移脚本（SQLite 方言）
- 新增 `.github/workflows/security.yml`（142 行）和 `.github/scripts/security.cjs`（467 行），安全扫描工作流
- 新增 `.github/workflows/sync-upstream.yml`（34 行），上游同步工作流
- 新增 `README.md`（499 行）和 `README_EN.md`（140 行），项目文档
- 新增 `LICENSE`（162 行），MIT 许可证
