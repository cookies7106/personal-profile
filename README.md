# 极简个人主页

一个可部署到 Cloudflare Workers 的极简个人主页。主页只展示头像、姓名和启用的联系方式；管理员可通过 `/admin` 登录并管理资料。前后台系统界面支持 English、简体中文和繁體中文，默认 English。前端 React + TypeScript + Vite，API 与静态资源由同一个 Worker 提供，所有持久化数据（包括头像）均在 Cloudflare KV。

## 功能

- Material Design 3 响应式主页，顶部 sticky 横向栏左侧提供 Blog / Projects 入口（当前均显示 404），右侧保留主题与语言菜单；Light、Dark、System 主题和三语言偏好按浏览器分别记忆。
- 英语、简体中文、繁体中文覆盖公开页、后台、加载/错误状态和表单；管理员填写的资料保持原样。
- 密码登录管理后台，服务端 HttpOnly Session、CSRF Token、登录失败限流、退出登录。
- 资料编辑、KV 头像上传/替换/删除（PNG、JPEG、WebP、GIF，最大 2 MiB）；标签栏 Favicon 即时跟随头像，以 SVG `clipPath` 居中裁成透明圆形，删除后回到项目默认图标。
- 可搜索、分类选择的品牌图标（含 Matrix、Element 等）及 Matrix ID 转 matrix.to 链接辅助；未知旧图标回退通用链接。
- 联系方式 CRUD 和排序、网站设置。
- 个人资料内容之后、About Website 之前可选展示由管理员维护的「公共网络服务」单列区域；未配置服务时主页不显示该区域或相关留白。
- 服务支持名称、简介、HTTP(S) 地址、顺序和 PNG/JPEG/WebP/安全 SVG 图标；图标独立保存在 KV，上传上限 256 KiB。前台和后台预览均使用 44px squircle 框及 `object-fit: contain`，不改变 KV 中的原始图标；服务区域通过 IntersectionObserver 轻量淡入并尊重减少动态效果设置。
- 公共服务之后提供可关闭的 About Website 页脚，显示服务端持久化访问次数和管理员设置的运行时间；未设置网站启用日期时明确显示未设置，不编造时长。
- 主页保持浏览器原生滚动；已移除 “Scroll to services” 引导按钮，公共服务区域保留 `public-network-services` 锚点。
- 公开 REST API、自动化 Worker API 测试和 GitHub Actions；所有分支及面向 main 的 PR 都会运行验证，只有 main push / main 上手动运行会进入部署 job。

## 技术栈与架构

React、TypeScript、Vite、Lucide、按需导入的 Simple Icons、原生 CSS、Cloudflare Workers、Workers Assets、Cloudflare KV、Wrangler、GitHub Actions。Vite 输出 `dist/`；Worker 通过 `ASSETS` 绑定提供 SPA 静态资源，并处理 `/api/*`；`/api/avatar` 和 `/api/favicon` 共享 KV 中的 `avatar` 值。Favicon 接口使用现有 Base64/MIME 数据生成自包含 SVG，`clipPath` 与 `xMidYMid slice` 实现透明正圆和居中 cover 裁切，不另存副本。KV 键包括 `profile`、`contacts`、`settings`、`avatar`、`public-services`、`public-service-icon:<id>`、`site-stats`、`session:<SHA-256 token>`。服务图标独立存储，避免放大服务列表值。登录限流由 Cloudflare Workers Rate Limiting Binding 承担，不会保存到 KV。头像内容以 Base64 与 MIME 类型存储在 `avatar` JSON 值中。

## 目录

```text
.github/workflows/deploy.yml  分支/PR 检查与 main 部署
src/                           React 前端与样式
src/components/PublicNetworkServices* 服务展示与后台管理组件
src/components/AboutWebsite.tsx 关于网站页脚和动态运行时间/访问数
src/i18n/                      en、zh-CN、zh-TW 翻译字典
src/components/contactIcons.tsx 联系方式图标统一注册表
src/components/ContactIconPicker.tsx 搜索分类图标选择器
src/lib/favicon.ts             即时刷新浏览器 Favicon
worker/index.ts                Worker API 和静态资源路由
worker/auth/                   Session 与 Cookie 工具
worker/storage/                KV 读写及默认数据
tests/                         Worker API 自动化测试
wrangler.jsonc                 Worker、Assets 和 KV 绑定
AGENTS.md                      长期开发约束
```

## 本地运行

需要 Node.js 22+ 和 npm。

```bash
cd personal-profile
npm ci
```

创建仓库 KV：

```bash
npx wrangler login
npx wrangler kv namespace create PROFILE_KV
```

命令返回的 namespace `id` 是本地 Wrangler 运行需要的绑定 ID。生产部署使用 GitHub Secret `PROFILE_KV_NAMESPACE_ID` 注入该 ID；仓库中的 `wrangler.jsonc` 保留占位符，Actions 只在 runner 工作区替换它。`workers_dev` 在配置中关闭。不要把 `preview_id` 与生产空间混用，也不要在部署工作流里创建、删除或清空 KV。绑定名称必须保持 `PROFILE_KV`。

本地运行时，在 `personal-profile/.dev.vars`（已 gitignore）放入：

```dotenv
ADMIN_PASSWORD="选择足够长且唯一的密码"
```

本地完整开发需要两个终端。先构建静态文件并启动 Wrangler Worker：

```bash
npm run build
npx wrangler dev
```

然后在第二个终端启动 Vite：

```bash
npm run dev
```

浏览器访问 Vite 地址（默认 `http://localhost:5173`）；Vite 将 `/api` 请求代理给 `http://127.0.0.1:8787` 上的 Wrangler。Worker 静态资源由 `dist/` 提供。修改前端后 Vite 热更新；修改 Worker 后 Wrangler 自动重载。

Wrangler 会使用 `.dev.vars` 的本地 Secret 和 `wrangler.jsonc` 中的 KV namespace ID。本地运行前需将占位符替换为你自己的 KV ID。生产 KV 不建议用于开发；可配置独立的预览 namespace 后再进行本地写入测试。

## Cloudflare 与首次部署

1. 在 Cloudflare 创建账户并启用 Workers；创建一次 KV namespace，复制命令输出的 ID。
2. 创建 Cloudflare API Token，仅授予目标账户的 Workers Scripts 编辑权限及 Workers KV Storage 编辑权限。保存账户 ID。
3. 将代码推送至 GitHub 仓库 `main` 分支。
4. 在仓库 **Settings → Secrets and variables → Actions** 配置：
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `PROFILE_KV_NAMESPACE_ID`（刚创建的 KV namespace ID）
   - `ADMIN_PASSWORD`（高强度且唯一）
5. 所有分支 push 和面向 main 的 PR 都会安装锁文件依赖、类型检查、测试和构建。由于验证和部署使用独立 runner，main 部署 job 会另外构建一次前端，生成 Wrangler 需要的 `dist/`。只有 main push 或在 main 上手动运行时，才会从 `PROFILE_KV_NAMESPACE_ID` Secret 在 runner 临时配置 KV 绑定、部署 Worker/Assets，并通过 `wrangler secret put ADMIN_PASSWORD` 写入 Worker Secret。
6. 在 Actions 页面等待 Deploy job 完成，通过你在 Cloudflare Dashboard 绑定的自定义域名访问主页及 `/admin`。本项目关闭 `workers.dev`，不在 Wrangler 配置中声明或覆盖自定义域名。

首次部署先部署 Worker，再配置 Secret。部署成功后工作流通过 Secret 命令更新同名 Worker Secret；密码不会作为公开 `vars` 或构建参数注入。以后每次 `main` 更新都会按相同顺序部署。部署不执行 KV namespace 创建、删除或清空，已有数据因此不会被重置。

### 手动部署与修改密码

```bash
npx wrangler login
npm run build
npx wrangler deploy
printf '%s' '新的强密码' | npx wrangler secret put ADMIN_PASSWORD
```

从 GitHub Actions 修改密码时，更新 Repository Secret `ADMIN_PASSWORD` 并重新运行 workflow。请勿把 `.dev.vars` 或含真实值的 `.env` 提交到仓库。

## 管理员操作

访问 `/admin`，输入部署时配置的密码。个人资料可更改姓名并编辑仅后台保存的简介；简介不显示在公开主页。头像选择 PNG/JPEG/WebP/GIF 文件，浏览器和 Worker 两侧限制 2 MiB，保存后即时刷新；删除头像后前台显示首字母占位。联系方式可新增、编辑名称/图标/URL、启停、上移/下移、删除，点击保存写入 KV。网站设置可更新标题、描述、显示名称和默认主题；独立的「About Website / 关于网站」设置页可关闭或开启页脚，并设置网站正式启用日期。启用日期为空时显示“未设置”，不会猜测上线时间。

「公共网络服务」模块允许添加、编辑、删除服务，设置显示名称、简介、HTTP(S) 地址及顺序。点击服务会在新标签页打开；URL 留空时只作为信息展示。图标可上传 PNG/JPEG/WebP 或严格过滤的 SVG，最大 256 KiB；图标独立写入 `public-service-icon:<id>`，服务元数据写入 `public-services`。前台和后台预览使用圆角方形框及 `object-fit:contain`，保留原图比例且不影响头像/Favicon 的圆形效果。服务区标题与条目使用轻量 IntersectionObserver 淡入动画，并遵守减少动态效果设置。先保存新服务后才可上传图标。删除服务或移除图标时 Worker 会删除对应图标值。不会预置 Bitwarden、UnifiedPush 等示例，也不需要清空或迁移已有 KV 数据。

公开接口：`GET /api/profile`、`GET /api/contacts`、`GET /api/settings`、`GET /api/services`、`GET /api/services/:id/icon`、`GET /api/avatar`、`GET /api/favicon`、只读 `GET /api/stats`。服务图标 URL 带版本参数且响应 `no-store`。管理接口：`POST /api/admin/login`、`POST /api/admin/logout`、`GET /api/admin/session`、`GET/PUT /api/admin/profile`、`GET/PUT /api/admin/contacts`、`PUT /api/admin/settings`、`GET/PUT /api/admin/services`、`POST/DELETE /api/admin/services/:id/icon`、`POST/DELETE /api/admin/avatar`。除登录外的管理接口需有效 Session；写入接口还需 `X-CSRF-Token`。

About Website 默认开启。旧 `settings` KV 对象缺少新字段时，Worker 会兼容读取为开启且启用日期为空；不会清理或重写生产数据。页脚开关和启用日期保存在 `settings`；访问计数单独保存在 `site-stats`，关闭页脚不会清除访问历史。

访问只在生产 apex 域名上的成功主页 HTML 文档导航计入。Worker 要求浏览器导航请求头，跳过预览 host、API/资源/后台路径、已存在 `pp_visit` 会话 Cookie 和已知自动化/爬虫 User-Agent；前端没有可写计数接口，也不收集 IP 或浏览历史。Cookie 是浏览器会话级去重，不是跨设备身份识别。统计失败不会影响主页。`/api/stats` 仅用于读取并设置 60 秒缓存提示。

## 检查命令

```bash
npm run typecheck
npm test
npm run build
```

## Cloudflare 免费套餐及边界

本项目没有 R2、D1、外部图床或自建服务器依赖。截至 2026-12-29，Cloudflare 官方列出的 Workers KV Free 限额包含每日 100,000 次读取、1,000 次写入和 1,000 次删除、1 GB 存储；单值最大 25 MiB，同一个 key 的写入上限为每秒 1 次。Workers Free 的请求限额另见 [Workers 定价与配额](https://developers.cloudflare.com/workers/platform/pricing/)。配额会变化，超额后对应操作会失败；部署前请查阅 Cloudflare 官方最新的 [KV 定价](https://developers.cloudflare.com/kv/platform/pricing/) 与 [KV 限制](https://developers.cloudflare.com/kv/platform/limits/)。通常个人主页流量足够低，但高流量或频繁管理写入可能需要付费方案。

KV 是最终一致性存储：写入在其他边缘位置传播需要时间，不能当作强一致数据库。头像响应禁用浏览器缓存，上传 URL 加随机查询参数以促使客户端重新读取；不同位置仍可能因 KV 最终一致性短暂看到旧值。KV 不提供事务/CAS，本项目将联系方式列表作为一个值写入，多人同时编辑可能以后写覆盖先写。KV 单条值大小上限为 25 MiB；2 MiB 原图 Base64 后约 2.67 MiB，低于单值限制。Workers KV 也有写入/列表等速率与操作限制；本项目管理写频率较低。

访问次数使用 `site-stats` KV key 读—加一—写。KV 不支持原子自增，并发首次访问可能写覆盖并少计；同一个 KV key 还限制为每秒一次写入，因此流量突增时写入可能失败并少计。该数字适合个人主页展示，不是精确账务统计。计数接口不可由前端任意增加数字。统计 KV 暂时不可读写时，主页照常显示，访问数可能暂不可用。

## 常见问题

- **登录时报 401**：检查 Actions Secret `ADMIN_PASSWORD` 是否存在，并重新运行部署工作流；检查 Worker Secret 是否已成功写入。
- **Worker 报 KV 绑定错误**：检查 `wrangler.jsonc` 中 `PROFILE_KV` 绑定名和 namespace ID。
- **主页正常但 API 失败**：查看 Worker 运行日志（不要输出 Secret），确认首次部署完成且 KV 已绑定。
- **头像不能上传**：确认 MIME 与真实格式相符，文件不大于 2 MiB，并检查后台 Session 是否过期；重新登录可刷新 CSRF token。
- **更新后暂时看到旧头像/资料**：KV 最终一致性会造成短暂延迟；头像 URL 有版本参数，等待传播或刷新。
- **Actions 安装失败**：检查 Node 22 环境、npm registry 可访问性及依赖日志；工作流失败会停止，不会运行部署步骤。
- **workers.dev 关闭后打不开**：请确认 Worker 的自定义域名仍绑定在 Cloudflare Dashboard 的 Domains & Routes；Wrangler 配置有意不声明或管理该 Dashboard 路由。

## 安全说明

Session 标识仅以 SHA-256 摘要形式作为 KV key，浏览器 Cookie 使用 HttpOnly、SameSite=Strict，HTTPS 下设置 Secure，12 小时过期。写入需要 Session 中绑定的 CSRF token。登录接口使用 Cloudflare Workers Rate Limiting Binding，按客户端 IP 配置每 60 秒 10 次。Cloudflare 文档说明该计数按边缘位置近似执行并异步同步，可能短时超过阈值，也不是严格的全球原子限流。`namespace_id` 是账户内唯一的正整数标识；若 `982741` 已用于其他 Rate Limiting Binding，请在 `wrangler.jsonc` 中换成另一个唯一整数。

## 许可证

本项目采用 [MIT License](LICENSE)。

## 语言与联系方式图标

默认界面语言为 English。右上角语言菜单可切换 English、简体中文或繁體中文；偏好保存在本机浏览器，不写入 Cloudflare KV。所有系统界面文本来自 `src/i18n/`。个人资料、联系方式名称和 URL 是管理员提供的内容，不做自动翻译。

公开主页最顶部是全宽 sticky 导航栏，Blog 和 Projects 分别链接到 `/blog` 与 `/projects`，当前均由 SPA fallback 显示 404；主题切换和语言菜单复用现有控件并排列在右侧。导航按钮标签随当前语言切换：Blog / Projects、博客 / 项目、部落格 / 專案。尚未创建对应页面。

管理员使用左侧图标导航切换概览、个人资料、公共网络服务、联系方式、网站设置和 About Website；面板通过隐藏/显示保留未保存的表单状态。手机端导航可横向滚动。

GitHub Actions 使用 `actions/checkout@v5` 和 `actions/setup-node@v5`（Action 自身为 Node.js 24 runtime）；项目依赖、类型检查、测试和构建仍使用 Node.js 22。

联系方式编辑区可搜索并按社交、通讯/联邦、开发平台和其他分类选择图标。平台品牌图标从 Simple Icons 按需导入，其他图标使用 Lucide；Matrix ID（例如 `@name:example.org`）可通过显式按钮转换为 `https://matrix.to/#/@name:example.org`，普通 URL 不会被自动改写。品牌图标由 Simple Icons 项目提供，使用时请遵循其品牌与商标规范。
