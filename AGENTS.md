# 项目约定（AGENTS.md）

## 工作目录与缓存规则（硬性要求）

所有改动、临时文件、缓存、依赖和产物都必须留在 `E:\github\Mscd-mu` 内，禁止写入 C 盘（包括 `%TEMP%`、`~/.capy/work` 以及各类工具的默认缓存目录）。

- 临时文件 / 草稿 / 脚本：放 `.cache/tmp/`（已在 `.gitignore` 中忽略），不要用 `~/.capy/work`（位于 C 盘）。
- 执行命令前把临时目录指到项目内：
  - bash：`export TMPDIR="$PWD/.cache/tmp" TMP="$PWD/.cache/tmp" TEMP="$PWD/.cache/tmp"`
  - PowerShell：`$env:TEMP = "E:\github\Mscd-mu\.cache\tmp"; $env:TMP = $env:TEMP`
- 工具缓存统一指到 `.cache/`：
  - npm：`npm_config_cache=E:\github\Mscd-mu\.cache\npm`
  - pnpm：`pnpm_config_store_dir=E:\github\Mscd-mu\.cache\pnpm-store`
  - wrangler：`WRANGLER_HOME=E:\github\Mscd-mu\.cache\wrangler`
  - EdgeOne CLI：`EDGEONE_STATE_DIR=E:\github\Mscd-mu\.cache\edgeone`
  - Python：`PIP_CACHE_DIR=E:\github\Mscd-mu\.cache\pip`、`PYTHONPYCACHEPREFIX=E:\github\Mscd-mu\.cache\pycache`
- 不要把缓存、日志、临时产物提交进 git。

## 项目速览

MSCD：以 NeteaseCloudMusicApi 为主后端、Meting API 为音频源的 Web 音乐客户端。

- 技术栈：原生 ES Modules，无构建步骤、无 `package.json`，clone 即可运行。
- 入口：`index.html`（单页入口 + 首帧前主题预解析）、`app.js`（引导、事件绑定、视图挂载、Wiki 启动）。
- 配置：`config.js`（后端地址、服务路由、超时重试、音质、MV、关于信息）。
- 业务模块：`src/*.js`，按职责拆分（`api` / `store` / `player` / `views` / `components` / `downloader` / `router` / `theme-manager` / `virtual-list` 等）。
- 样式与主题：`styles.css`、`tokens.css`、`themes/index.json`、`themes/<id>/theme.css`（内置 `mono` / `mono-round` / `md3`；`md3` 通过 `themes/md3/theme.js` 支持种子色动态生成 MD3 明暗色调板）。
- 部署：双平台 —— Cloudflare Pages（`wrangler.toml` + `_routes.json` + `.assetsignore`）与 EdgeOne Makers（`edgeone.json`），纯静态无构建步骤，两边配置互不干扰。EdgeOne 构建器会忽略点文件并复制仓库根目录全部文件（`docs/` 也会被部署），但会排除 `functions/` 与 `edge-functions/`。
- 路由：hash 路由（`location.hash`），无需 SPA 重写；资源引用均为相对路径。
- Proxy：`functions/_proxy-core.js` 为共享核心，`functions/proxy.js`（CF Pages Function）与 `edge-functions/proxy.js`（EdgeOne Edge Function）为入口；`config.proxy = '/proxy?url='`。白名单默认取 `config.js` 的后端 / Wiki 域名 + `.music.126.net`，可在 `config.proxyAllowedHosts` / `config.proxyAllowedOrigins` 或环境变量 `PROXY_ALLOWED_HOSTS` / `PROXY_ALLOWED_ORIGINS` 追加（见 README「代理配置」）。

## 本地运行

```bash
python -m http.server 8080
# 或 npx wrangler pages dev . --port 8080
# 或 npx edgeone makers dev（默认 8088 端口）
```

打开 `http://localhost:8080`（EdgeOne CLI 为 `http://localhost:8088`）。ES Modules 受同源策略限制，不能直接以 `file://` 打开 `index.html`。

## 改动约定

- 保持「无构建步骤、原生 ES Modules」：不要引入打包器或框架，除非明确要求。
- 代码风格跟随现有文件（4 空格缩进、单引号、分号、中文 UI 文案）。
- 提交信息使用中文，沿用 `feat:` / `fix:` 前缀（如 `fix: 删除已禁用的 Proxy 函数以停止额度消耗`）。
- 改动后至少用本地静态服务器打开页面确认无控制台报错。
