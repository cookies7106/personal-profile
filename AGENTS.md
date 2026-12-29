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
- 使用 `PROFILE_KV` Worker Binding；部署不得删除、重建或重置命名空间。头像和动态 Favicon 共用 `avatar` KV 值。
- 生产配置关闭 `workers.dev`；不在 Wrangler 配置中新增、替换或删除 Dashboard 管理的自定义域名路由。实际域名绑定需要 Cloudflare Dashboard 确认。
- 考虑 KV 最终一致性；头像与 Favicon 响应使用 `no-store`，头像更新返回带随机参数的新 URL。
- KV 免费额度和请求配额会变更，README 中说明其边界并核对 Cloudflare 官方当前限制。

## 安全规范

- 禁止硬编码密码或泄露环境变量、Secret。
- 所有管理 API 必须验证服务端 Session；写请求验证 CSRF Token。
- 验证并限制所有用户输入；上传检查真实文件签名及大小。
- 维护 XSS、CSRF、暴力破解防护；不得为通过测试而削弱安全措施。
- 不在日志、响应或前端代码中暴露敏感信息。

## UI 规范

- 前后台统一采用 Material Design 3 视觉语言，优先适配手机。
- 公开页顶部使用全宽 sticky 横向导航栏：Blog、Projects 仅为无跳转视觉入口；现有主题和语言控件在同一栏右侧复用原交互。管理员后台使用带实际菜单项图标和选中态的侧栏页面切换，切换时保留未保存表单。
- 导航栏在桌面和移动端保持左右分布、单行且不溢出；所有按钮保持可访问的鼠标、触摸和键盘操作。
- 主页只展示头像、姓名和启用的联系方式；个人简介仅在后台可编辑，不公开渲染。
- 提供 light、dark、system 主题，支持减少动态效果设置。
- 主页资料下方、主页内容末尾可选展示 Public Network Services；服务为空时整个区域必须隐藏，按管理员 order 单列自然排版，不添加示例生产数据或固定高度/占位留白。服务图标使用圆角方形/squircle 框、`object-fit:contain`，不得裁成圆形；该样式不能影响圆形头像/Favicon。
- 公共服务区域使用轻量 IntersectionObserver 进入动画，标题先于服务条目、条目按顺序渐入；尊重 `prefers-reduced-motion`，不得拦截原生滚动。
- 主页滚动使用浏览器原生滚动和锚点定位；删除旧的 “Scroll to services” 首页引导按钮，但保留 `public-network-services` 区域 ID。不得拦截 wheel 或模拟惯性，必须尊重 `prefers-reduced-motion`。

## 国际化规范

- 网站完整支持 English (`en`)、简体中文 (`zh-CN`) 和繁體中文 (`zh-TW`)，默认 English。
- 所有系统 UI 文本通过 `src/i18n/` 的统一翻译函数管理，三份字典的 key 必须一致；缺少翻译时回退英语。
- 公开导航的 Blog / Projects 标签分别翻译为英语、简体中文和繁体中文，切换语言立即更新；未实现路由前不为它们添加跳转。
- 语言偏好保存在当前用户浏览器，不写入 KV；管理员填写的个人内容不翻译。

## 公共网络服务规范

- `PublicNetworkService` 列表使用 `public-services` KV key；每个图标独立存为 `public-service-icon:<id>`，禁止把多个图标合并到列表值。
- 单个图标最大 256 KiB，只接受真实 PNG、JPEG、WebP 或经严格标签/属性 allowlist 检查的 SVG；用户上传数据不得作为 HTML 注入。
- 前台和后台服务图标预览均使用圆角方形/squircle `overflow:hidden` 框与 `object-fit:contain`，不重写或另存图像数据。头像和 Favicon 继续使用圆形效果。
- 服务读写使用 Worker API。管理写入必须走现有 Session 和 CSRF 检查；URL 仅允许无凭据的 HTTP/HTTPS。
- 删除服务或移除图标时清理相应图标 KV key。更新服务不能更改头像、资料、联系方式或既有 KV key。
- 公共主页服务接口失败时不能影响个人资料和联系方式显示；没有服务时不渲染空标题或列表。
- 不向 KV 初始化 Bitwarden、UnifiedPush 等示例记录；所有展示内容由管理员明确添加。

## 联系方式图标规范

- 所有联系方式图标只能从 `src/components/contactIcons.tsx` 统一注册表解析。
- 新增平台优先复用 Lucide 或按需导入 Simple Icons；Matrix 是必需支持项，未知旧图标必须回退 Generic Link。
- 管理后台通过搜索/分类图标选择器编辑图标；用户填写的显示名称和 URL 原样保存。

## Favicon 规范

- 页面首次解析直接加载带版本参数的 `/api/favicon`；该接口复用 `getAvatar` 读取 KV 当前头像并生成自包含 SVG 圆形裁剪，不得另存头像副本。
- SVG 必须使用 `clipPath` 圆形遮罩和 `xMidYMid slice` 居中 cover 裁切；响应 MIME 为 `image/svg+xml`，缓存策略为 `no-store`。
- 上传、替换、删除头像后必须刷新 Favicon URL 版本参数；头像缺失、KV 数据无效或图标加载失败时回退项目默认 `public/favicon.svg`。

## About Website 与访问统计规范

- About Website 位于公共网络服务区域之后、主页最底部；关闭 `settings.showAboutWebsite` 时必须隐藏完整页脚且不留下空容器。旧 KV 设置缺少此字段时按开启读取，不执行破坏性迁移。
- `settings.launchDate` 只接受 `YYYY-MM-DD` 或 `null`。不得编造启用日期；以 UTC 日期零点计算运行时间，每分钟更新一次。
- 访问统计与网站设置分开存储在 `site-stats` KV key，数据形状为 `{ "visitCount": number }`。`GET /api/stats` 只读，禁止提供由客户端传入增量或总数的接口。
- 仅在生产 apex 域名 `/` 成功返回 HTML 且请求符合浏览器文档导航特征时计数；跳过预览域名、API/静态资源/后台请求、已有会话标记及已知自动化或爬虫 User-Agent。会话标记使用 Secure、HttpOnly、SameSite=Lax Cookie。不得保存明文 IP 或浏览历史。
- 主页服务失败不能阻止页面显示。访问计数通过 KV 读、加一、写回；KV 最终一致且不提供原子比较交换，并发首次访问可能覆盖更新并导致少计。不得宣称计数绝对精确，不为此擅自添加付费或新数据库。
- 关闭/重新开启 About Website 或修改启用日期不得清除、覆盖或重置 `site-stats`。

## GitHub Actions 规范

- 主分支部署使用 GitHub Actions，敏感信息只从 Repository Secrets 注入。
- Cloudflare KV namespace ID 通过 `PROFILE_KV_NAMESPACE_ID` 注入并仅在 Actions runner 临时写入 Wrangler 配置；不得创建或重置 namespace。
- `workers_dev` 必须保持 `false`；不盲目声明自定义域名。Dashboard 管理的现有域名需保留，变更前先确认绑定状态。
- 类型检查、测试和构建成功后才可部署。
- 不把 Secret 写入仓库或构建产物；部署过程中不得重置 KV。

## 开发与测试规范

代码修改后运行 `npm run typecheck`、`npm test` 和 `npm run build`，检查现有功能、安全边界和 Wrangler 配置。涉及依赖和平台配额时查阅官方资料。

## 修改原则

- 修改前阅读相关代码，优先做小范围调整。
- 不随意升级全部依赖、重构无关模块或删除已有功能。
- 不留下未实现的核心功能；架构变化同步更新文档。

## 自动提交与推送

- 每次完成代码修改并通过上述类型检查、测试和构建后，自动提交本次任务的改动，随后执行 `git push` 推送到当前分支的上游，无需再次询问。
- 仅提交本次任务涉及的改动，保留其他未提交的工作。禁止强制推送。检查或推送失败时，排查并修复问题后重试，无法解决时向用户说明原因和推送状态。
