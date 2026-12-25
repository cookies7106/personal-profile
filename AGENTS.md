# AGENTS.md

## 项目介绍

这是一个极简 Material Design 3 风格个人主页，前端使用 React、TypeScript、Vite；同一个 Cloudflare Worker 通过 Workers Assets 提供前端，并提供 REST API。Cloudflare KV 保存网站资料、联系方式、设置、头像和短期会话。

## 项目目录结构

- `src/`：React 页面、API 客户端与响应式样式。
- `worker/`：Worker 路由、认证和 KV 数据访问。
- `tests/`：Worker API 自动化测试。
- `public/`：Vite 公共静态资源。
- `.github/workflows/deploy.yml`：主分支自动部署。
- `wrangler.jsonc`：Worker、Assets 与 KV 绑定。
- `README.md`：中文开发及部署指南。

## 技术规范

- 使用 TypeScript，React 组件化开发。
- 遵循 Material Design 3 的颜色角色、圆角、层级和可访问性交互原则。
- 优先使用已有依赖，避免重复实现并保持代码易读。
- 不添加博客、文章、动态、项目展示等主页功能。

## Cloudflare 规范

- 使用 Cloudflare Workers 运行后端，Cloudflare KV 保存全部持久化数据。
- 头像必须直接存储于 KV；禁止 R2、D1、外部图床或其他数据服务。
- 禁止把持久化数据放入 Worker 全局变量；仅使用请求绑定。
- 使用 `PROFILE_KV` Worker Binding；部署不得删除、重建或重置命名空间。
- 考虑 KV 最终一致性；头像响应使用短缓存，上传返回带随机参数的新 URL。
- KV 免费额度和请求配额会变更，README 中说明其边界并核对 Cloudflare 官方当前限制。

## 安全规范

- 禁止硬编码密码或泄露环境变量、Secret。
- 所有管理 API 必须验证服务端 Session；写请求验证 CSRF Token。
- 验证并限制所有用户输入；上传检查真实文件签名及大小。
- 维护 XSS、CSRF、暴力破解防护；不得为通过测试而削弱安全措施。
- 不在日志、响应或前端代码中暴露敏感信息。

## UI 规范

- 前后台统一采用 Material Design 3 视觉语言，优先适配手机。
- 主页只展示头像、姓名和启用的联系方式；个人简介仅在后台可编辑，不公开渲染。
- 提供 light、dark、system 主题，支持减少动态效果设置。

## GitHub Actions 规范

- 主分支部署使用 GitHub Actions，敏感信息只从 Repository Secrets 注入。
- Cloudflare KV namespace ID 通过 `PROFILE_KV_NAMESPACE_ID` 注入并仅在 Actions runner 临时写入 Wrangler 配置；不得创建或重置 namespace。
- 类型检查、测试和构建成功后才可部署。
- 不把 Secret 写入仓库或构建产物；部署过程中不得重置 KV。

## 开发与测试规范

代码修改后运行 `npm run typecheck`、`npm test` 和 `npm run build`，检查现有功能、安全边界和 Wrangler 配置。涉及依赖和平台配额时查阅官方资料。

## 修改原则

- 修改前阅读相关代码，优先做小范围调整。
- 不随意升级全部依赖、重构无关模块或删除已有功能。
- 不留下未实现的核心功能；架构变化同步更新文档。
