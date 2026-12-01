# FlexVault

Bitwarden 兼容的自托管密码管理器。基于 [NodeWarden](https://github.com/shuaiplus/nodewarden) 开发，新增可独立运行的 Node.js 服务和 Docker 镜像，同时保持原始 Cloudflare Workers 部署模式完全兼容。三种模式运行的是同一套服务端代码。

[English](./README.md) · [文档 Wiki](https://github.com/lj5645/FlexVault/wiki) · [更新记录](https://github.com/lj5645/FlexVault/wiki/Update-History)

> **免责声明**
> 本项目仅供学习与交流使用，请定期备份你的密码库。
> 本项目与 Bitwarden 官方无关，请不要向 Bitwarden 官方反馈 FlexVault 的问题。

## 文档

完整文档维护在[项目 Wiki](https://github.com/lj5645/FlexVault/wiki)，每个页面均为中英双语：

- [部署方式概览](https://github.com/lj5645/FlexVault/wiki/Deployment) — 对比三种部署方式
  - [Node.js 部署](https://github.com/lj5645/FlexVault/wiki/Deploy-Nodejs)
  - [Docker 部署](https://github.com/lj5645/FlexVault/wiki/Deploy-Docker)
  - [Cloudflare Workers 部署](https://github.com/lj5645/FlexVault/wiki/Deploy-Cloudflare-Workers)
- [使用方法](https://github.com/lj5645/FlexVault/wiki/Usage) — 账号、官方客户端、密码库功能
- [配置](https://github.com/lj5645/FlexVault/wiki/Configuration) — 环境变量
- [反向代理与 HTTPS](https://github.com/lj5645/FlexVault/wiki/Reverse-Proxy-and-HTTPS)
- [安全](https://github.com/lj5645/FlexVault/wiki/Security)
- [常见问题](https://github.com/lj5645/FlexVault/wiki/FAQ)
- [更新记录](https://github.com/lj5645/FlexVault/wiki/Update-History) — 全部版本

公开发布记录见 [RELEASE_NOTES.md](./RELEASE_NOTES.md)。

## 开源协议

LGPL-3.0
