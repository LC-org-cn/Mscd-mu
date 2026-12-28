<div align="center">
<img src="https://readme-typing-svg.demolab.com?font=Poiret+One&size=90&duration=1200&pause=0&repeat=false&color=2D2D2D&center=true&vCenter=true&width=600&height=140&lines=MSCD" alt="MSCD" />
<br />
<a href="https://github.com/ENA-QWQ/MSCD/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-2d2d2d?style=flat-square" alt="License" /></a>
<a href="https://pages.cloudflare.com/"><img src="https://img.shields.io/badge/Deploy-Cloudflare%20Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Pages" /></a>
<a href="https://pages.edgeone.ai/"><img src="https://img.shields.io/badge/Deploy-EdgeOne%20Makers-0052D9?style=flat-square" alt="EdgeOne Makers" /></a>
<img src="https://img.shields.io/badge/Build-None-brightgreen?style=flat-square" alt="No Build" />
<img src="https://img.shields.io/badge/Module-ES%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="ES Modules" />
</div>

# MSCD

> 自述文件部分由 LLM 生成。

以 NeteaseCloudMusicApi 为主后端、Meting API 作音频源的 Web 音乐客户端。原生 ES Modules，clone 即可运行，无构建步骤，可部署于 Cloudflare Pages 或 EdgeOne Makers。

本项目仅为客户端实现，不提供音乐存储与检索服务。所有数据来源于使用者自行配置的第三方接口。

## 在线演示

https://mscdownload.pages.dev/

## 截图

<details>
<summary>点击展开截图</summary>

![img_1](docs/img_1.png)
![img](docs/img.png)
![img_2](docs/img_2.png)
![img_3](docs/img_3.png)
![img_4](docs/img_4.png)
![img_5](docs/img_5.png)
![img_9](docs/img_9.png)
![img_6](docs/img_6.png)
![img_7](docs/img_7.png)
![img_8](docs/img_8.png)

</details>

## 架构

原生 ES Modules，无构建步骤。`app.js` 负责引导、事件绑定、视图挂载与 Wiki 启动；业务逻辑分布在 `src/` 下的独立模块。

### 服务路由

| 功能 | 默认后端 | 说明 |
| --- | --- | --- |
| `search` | `netease` | 主。综合搜索，Meting 的搜索字段不完整，不建议改 |
| `song` | `meting` | 音频源 + Netease 补全。`api.song()` 会走 `enrichSongsWithAlbum()` 用 Netease 补 `album` / `albumId` / `artists` / `pop` |
| `url` | `meting` | **音频源**。这是 Meting 的核心用途，不建议改 |
| `lyric` | `meting` | 音频源兜底。`resolveLyric()` 先试 Netease `/lyric/new`（YRC 逐字 + 翻译），失败才回退到这里 |
| `album` | `netease` | 主 |
| `playlist` | `netease` | 主 |
| `artist` | `netease` | 主 |
| `user` | `netease` | 主 |
| `mv` | `netease` | 主。Meting 没有 MV 接口 |

### 其他核心模块

- **Store**：单例 + 订阅模式，`store.subscribe` 增量渲染。除常规状态外，维护三套曲目集合：`visibleTracks`（当前渲染）、`allTracks`（全选）、`filteredTracks`（筛选结果），多选 / 条件选择依赖这三套集合。
- **Router**：基于 `location.hash`，同步 `playbackOpen` / `search.detail` / `view` 到 URL，支持前进后退与分享链接。路由形态：`#/song/:id`、`#/song/:id?mode=mv`、`#/mv/:mvid`、`#/artist|album|playlist/:id`、`#/search?q=&type=&page=`、`#/queue|downloads|status|settings|myfavorites`。
- **Proxy（可选，防滥用）**：`functions/proxy.js`（Cloudflare Pages Function）与 `edge-functions/proxy.js`（EdgeOne Edge Function）共用 `functions/_proxy-core.js`。仅允许代理白名单主机（默认：`config.js` 中配置的后端 / Wiki 域名 + `.music.126.net`，可在 `config.proxyAllowedHosts` 或环境变量 `PROXY_ALLOWED_HOSTS` 追加自建反代 CDN 等域名）；拒绝内网 / 本地地址、非 443 端口、带凭据 URL 与 3xx 重定向；仅允许 GET / HEAD / OPTIONS；仅放行 JSON / 文本 / 音频 / 图片 / 视频等响应类型并限制单响应大小；CORS 仅允许同源（`config.proxyAllowedOrigins` / `PROXY_ALLOWED_ORIGINS` 可追加）；按 IP 与全局限流。默认关闭，用户在设置里开启 `apiProxy` / `playProxy` / `downloadProxy` 后才生效。
- **Wiki Worker**：`src/wiki-worker.js` 为独立 module Worker，按批次并发抓取百科（并发 4、批次 16），结果写入 IndexedDB（`mscd-wiki`）。
- **Downloader**：`src/downloader.js` 使用 File System Access API 的目录句柄持久化在 IndexedDB（`mscd-fs`），支持 blob / stream / batch-zip 三种模式。

## 项目结构

```
.
├── index.html                    # 单页入口 + 首帧前主题预解析
├── app.js                        # 应用引导、事件绑定、视图挂载、Wiki 启动
├── config.js                     # 后端地址、服务路由、超时重试、音质等级、MV、关于信息
├── styles.css                    # 全量样式
├── tokens.css                    # 基底变量（布局尺寸、字体、缓动、圆角、兜底配色）
├── wrangler.toml                 # Cloudflare Pages 项目配置
├── wrangler.worker.toml          # Cloudflare Workers 静态资源配置（新控制台默认流程）
├── worker.js                     # Cloudflare Workers 入口（/proxy + 静态资源）
├── edgeone.json                  # EdgeOne Makers 项目配置（纯静态，无构建）
├── _routes.json                  # Cloudflare Pages Functions 路由（仅 /proxy）
├── .assetsignore                 # Cloudflare 部署时排除非静态文件
├── functions/
│   ├── _proxy-core.js            # 代理核心逻辑（CF Pages / CF Workers / EdgeOne 共用）
│   └── proxy.js                  # Cloudflare Pages Function 入口
├── edge-functions/
│   └── proxy.js                  # EdgeOne Edge Function 入口
├── themes/
│   ├── index.json                # 主题清单
│   ├── mono/theme.css            # 默认主题
│   ├── mono-round/theme.css      # 圆角结构变体
│   └── md3/
│       ├── theme.css             # Material Design 3 主题（令牌 + 组件样式）
│       └── theme.js              # 种子色动态生成 MD3 明暗色调板
└── src/
    ├── api.js                    # Netease / Meting 双适配器
    ├── audio-effects.js          # Web Audio 音效链
    ├── components.js             # SongRow / CollectionCard / ArtistCard / Modal / Toast / Dropdown / AccountButton / 分享图
    ├── dom.js                    # el() 元素构造器与工具函数
    ├── downloader.js             # 分片下载、标签写入、任务调度、FS Access
    ├── filter.js                 # 筛选字段定义、运算符、条件求值
    ├── filter-editor.js          # 筛选条件编辑器（条件树 UI）
    ├── history.js                # 下载历史 IndexedDB
    ├── list-gestures.js          # 列表拖拽排序 / 框选 / 跨列表拖拽
    ├── lyric.js                  # LRC / YRC / 逐字 JSON 解析与合并
    ├── media-session.js          # Media Session API 封装
    ├── mosaic-view.js            # 马赛克视图
    ├── mv-player.js              # MV 播放、画质切换、全屏、MV 下载调度
    ├── playback-view.js          # 全屏播放页（歌词、光晕、移动端控制）
    ├── player.js                 # 播放器状态机
    ├── router.js                 # 基于 hash 的前端路由
    ├── share-card.js             # Canvas 分享图生成（含二维码）
    ├── sidebar-tree.js           # 侧边栏树：收藏 / 队列 / 下载 / 状态
    ├── store.js                  # 全局状态与持久化
    ├── theme.js                  # 主题模式解析与配色变量生成
    ├── theme-manager.js          # 主题清单加载、切换、accent 派生、跨标签同步
    ├── tooltip.js                # 自定义 tooltip
    ├── views.js                  # Home / Search / Queue / Downloads / Status / Settings / Liked / MyFavorites
    ├── virtual-list.js           # 虚拟列表
    ├── wiki.js                   # 百科缓存（IndexedDB）、抓取调度与进度 UI
    └── wiki-worker.js            # 百科抓取 Worker
```

## 配置

`config.js` 是唯一的配置入口：

```js
export const config = {
    proxy: '/proxy?url=', // 同源代理前缀；也可改为自建代理，如 'https://your-proxy.example.com/?url='
    proxyAllowedHosts: [],   // 额外允许代理的目标主机，如 'cdn.example.com' 或 '.example.com'（含子域名）
    proxyAllowedOrigins: [], // 额外允许跨域调用代理的站点 Origin，如 'https://app.example.com'

    backends: {
        netease: { base: 'https://your-netease-api.example.com/' },
        meting:  { base: 'https://your-meting-api.example.com/' },
    },

    services: {
        search:   'netease',
        song:     'meting',
        url:      'meting',
        lyric:    'meting',
        album:    'netease',
        playlist: 'netease',
        artist:   'netease',
        user:     'netease',
        mv:       'netease',
    },

    timeout: 15000,
    retry: {
        maxRetries: 3,
        baseDelay: 1000,
    },
    quality: {
        levels: [
            { id: 128,  label: '标准' },
            { id: 192,  label: '较高' },
            { id: 320,  label: 'HQ'   },
            { id: 2000, label: '无损' },
        ],
        default: 320,
        download: 320,
    },
    mv: {
        levels: [
            { br: 480,  label: '480P' },
            { br: 720,  label: '720P' },
            { br: 1080, label: '1080P' },
        ],
        default: 1080,
        download: 1080,
    },
    download: {
        concurrency: 3,
        retry: 3,
        retryDelay: 1000,
    },
    ui: {
        perPage: 50,
        themeColor: '',
        defaultTheme: 'mono',
        themeManifest: 'themes/index.json',
    },

    about: {
        version: '2026-10-05',
        content: `...Markdown...`,
    },
};
```

顶层字段 `backend` 是 `backends.meting.base` 的旧兼容字段（`Meting` 构造里 `backends.meting.base ?? cfg.backend`），新配置请统一用 `backends`。

`retry` 是**指数退避**：第 n 次重试等待 `baseDelay * 2^(n-1)`。

## 部署

项目为纯静态站点（无构建步骤），同一份代码可同时部署到 Cloudflare（Workers 静态资源或 Pages）和 EdgeOne Makers，各平台配置文件互不干扰。

### Cloudflare Workers（新控制台默认）

Cloudflare 新控制台的「Create application / 连接 Git 仓库」默认创建的是 **Worker**（Workers Builds），部署命令默认是 `npx wrangler deploy`。本仓库已提供 `worker.js` + `wrangler.worker.toml`（静态资源 + `/proxy` Worker 入口）：

1. Cloudflare Dashboard → Workers & Pages → Create application → 连接 Git 仓库，选择本仓库与 `main` 分支。
2. Build command：留空；Deploy command 改为：
   ```bash
   npx wrangler deploy --config wrangler.worker.toml --name "${WRANGLER_CI_OVERRIDE_NAME:-mscdownload}"
   ```
3. 推送 `main` 自动部署。Workers Builds 会自动注入 `WRANGLER_CI_OVERRIDE_NAME`（当前项目名），命令会自动使用它；本地运行回退到 `mscdownload`，不需要手动改项目名。

CLI：

```bash
npx wrangler login
npx wrangler dev --config wrangler.worker.toml      # 本地预览（含 /proxy）
npx wrangler deploy --config wrangler.worker.toml --name "${WRANGLER_CI_OVERRIDE_NAME:-mscdownload}"  # 部署
```

- 非交互 / CI：设置 `CLOUDFLARE_API_TOKEN`（以及 `CLOUDFLARE_ACCOUNT_ID`）。
- 环境变量：Worker → Settings → Variables and Secrets，或 `wrangler.worker.toml` 的 `[vars]`。
- `worker.js` 处理 `/proxy`（复用 `functions/_proxy-core.js`），其余请求交给静态资源；`.assetsignore` 排除 `functions/`、`worker.js`、`wrangler*.toml`、`README.md` 等非静态文件。

> 如果构建日志出现 `Executing user deploy command: npx wrangler deploy`，随后报 `Missing entry-point to Worker script or to assets directory` 或 `It seems that you have run wrangler deploy on a Pages project`，说明项目是 Worker（Workers Builds）但部署命令用了 Pages 配置。把 Deploy command 改成上面的 `npx wrangler deploy --config wrangler.worker.toml --name "${WRANGLER_CI_OVERRIDE_NAME:-mscdownload}"` 即可，项目名会自动适配。

> 如果 Cloudflare 上创建的是 **Pages** 项目（不是 Worker），请用下面的 Pages 配置；不要用 `npx wrangler deploy`。

### Cloudflare Pages

**方式 A：Git 集成**

1. Fork 本仓库。
2. Cloudflare Dashboard → Workers & Pages → Create → **Pages** → Connect to Git（注意选 Pages，不是 Create application 的 Worker 流程）。
3. 构建配置：
   - **Build command**：留空
   - **Build output directory**：`/`
   - **Install command**：留空（项目无 `package.json`，无构建步骤）
4. 推送 `main` 分支自动触发部署。

**方式 B：CLI 直接上传**

```bash
npx wrangler login                                                        # 浏览器登录（CI 用 CLOUDFLARE_API_TOKEN）
npx wrangler pages project create mscdownload --production-branch=main    # 首次创建项目
npx wrangler pages dev . --port 8080                                      # 本地预览（含 /proxy 函数）
npx wrangler pages deploy . --project-name=mscdownload --branch=main      # 部署
```

- 非交互 / CI：设置 `CLOUDFLARE_API_TOKEN`（以及 `CLOUDFLARE_ACCOUNT_ID`）。
- 环境变量：Dashboard → Pages → 项目 → Settings → Environment variables；或用 `npx wrangler pages secret put <KEY> --project-name=mscdownload`（密钥）；普通变量也可写在 `wrangler.toml` 的 `[vars]`。
- `wrangler.toml` 为 Cloudflare Pages 项目配置（`name = "mscdownload"`、`pages_build_output_dir = "."`）；`functions/proxy.js` 会被自动识别为 Pages Function（`/proxy`），`_routes.json` 把函数调用限制在 `/proxy` 路由，静态资源不消耗函数额度；`.assetsignore` 会在部署时排除 `docs/`、`edge-functions/`、`functions/`、`worker.js`、`wrangler*.toml` 等非静态文件。
- 升级前建议先在本地 `npx wrangler pages dev . --port 8080` 测一遍。

### EdgeOne Makers

**方式 A：控制台 Git 集成**

1. Fork 本仓库（或直接使用本仓库）。
2. 腾讯云 EdgeOne 控制台 → Makers → 创建项目 → 导入 Git 仓库，选择仓库与 `main` 分支。
3. 框架预设选「其他 / 静态站点」。`edgeone.json` 已声明空构建命令、空安装命令与根目录输出（`outputDirectory: "./"`），会自动覆盖控制台里的构建配置，直接部署即可。
4. 推送 `main` 分支会自动触发部署。

**方式 B：CLI 部署**

```bash
npx edgeone login                                     # 浏览器登录；CI 可用 -t <token> 或 MAKERS_API_TOKEN
npx edgeone makers dev                                # 本地预览，默认 http://localhost:8088
npx edgeone makers deploy -n mscd-mu -e production    # 部署（首次会创建项目；已有项目可省略 -n）
npx edgeone makers env set PROXY_ALLOWED_HOSTS "cdn.example.com" -e production  # 设置环境变量
npx edgeone makers env ls -e production               # 查看环境变量
```

- 非交互 / CI：设置 `MAKERS_API_TOKEN`（或 `-t`）。
- 也可使用独立 CLI：`npx @edgeone/makers dev` / `npx @edgeone/makers deploy`（二进制名 `makers`）。
- `edge-functions/proxy.js` 会被自动识别为 Edge Function（路由 `/proxy`）；`functions/` 与 `edge-functions/` 不会作为静态资源部署。
- 站点使用 hash 路由，无需配置 SPA 重写；如需自定义响应头、重定向或重写，在 `edgeone.json` 的 `headers` / `redirects` / `rewrites` 中配置。

### 代理配置（可选）

代理默认关闭，用户在设置里开启「接口请求使用代理 / 播放使用代理 / 下载使用代理」后才会走同源 `/proxy?url=`。代理已做防滥用限制：只代理白名单主机，不会成为任意网站的开放代理。

**使用自建反代 CDN（如 AxisNow）**：`config.js` 的 `proxyAllowedHosts` 已预置 AxisNow 的 `alidns-3.com`、`alidns-2.com` 及其子域名；如果音频 / 封面 / 接口地址换成了其他反代域名，把该域名加进 `proxyAllowedHosts`（如 `'cdn.example.com'` 或 `'.example.com'` 匹配子域名），或设置环境变量 `PROXY_ALLOWED_HOSTS`；`config.backends.*.base` 与 `config.wiki.*` 里的域名会自动加入白名单。如果站点本身挂在反代 CDN 后面，现代浏览器的 `Sec-Fetch-Site: same-origin` 会直接放行，无需额外配置；极老浏览器可把公开域名加到 `config.proxyAllowedOrigins`。

Cloudflare（Workers/Pages）和 EdgeOne Makers 都可通过项目环境变量调整（Cloudflare：Worker/Pages 项目设置 → 环境变量，或 `npx wrangler pages secret put <KEY> --project-name=mscdownload`；EdgeOne Makers：项目设置 → 环境变量，或 `npx edgeone makers env set <KEY> <VALUE> -e production`）。这些是服务端代理函数的环境变量，全部可选；不设置也能正常部署和运行（代理默认关闭，用户在设置里开启后才走 `/proxy`）。后端地址仍在 `config.js` 的 `backends` / `wiki` 中配置，不是环境变量。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PROXY_ALLOWED_HOSTS` | 空 | 额外允许代理的主机，逗号分隔；`.example.com` 匹配其子域名。默认已包含 `config.js` 里的后端 / Wiki 域名、`.music.126.net` 与 `proxyAllowedHosts` 预置的 AxisNow 域名 |
| `PROXY_ALLOWED_ORIGINS` | 空 | 额外允许跨域调用代理的 Origin（默认仅同源） |
| `PROXY_RATE_LIMIT_PER_MINUTE` | `1200` | 每 IP 每分钟请求上限，`0` 关闭 |
| `PROXY_RATE_LIMIT_PER_DAY` | `20000` | 每 IP 每天请求上限，`0` 关闭 |
| `PROXY_GLOBAL_RATE_LIMIT_PER_MINUTE` | `3000` | 每边缘节点每分钟全局上限，`0` 关闭 |
| `PROXY_MAX_RESPONSE_BYTES` | `209715200` | 单响应最大字节数（200MB） |
| `PROXY_BLOCKED_IPS` | 空 | 额外封禁的客户端 IP，逗号分隔 |

CLI 认证（仅命令行部署 / CI 需要，不是站点运行环境变量）：

| 平台 | 变量 | 说明 |
| --- | --- | --- |
| Cloudflare（Workers/Pages） | `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` | 非交互部署；也可用 `npx wrangler login` 浏览器登录 |
| EdgeOne Makers | `MAKERS_API_TOKEN` | 非交互部署；也可用 `npx edgeone login` 浏览器登录，或 `-t <token>` |

**CDN 依赖**：

- `jszip@3.10.1`（batch-zip 打包）
- `browser-id3-writer@4.0.0`（MP3 标签）
- `qrcode-generator@1.4.4`（分享图二维码）
- 字体：`LXGW WenKai Light`（jsDelivr）、`Poiret One`（Google Fonts）

离线 / 内网部署需要提前镜像这些资源。

### 后端准备

**必须部署**：

1. **NeteaseCloudMusicApi**（主后端，元数据）：https://github.com/Binaryify/NeteaseCloudMusicApi
2. **Meting API**（音频源，直链解析）：https://github.com/metowolf/Meting

两个都部署后填入 `config.backends.*.base`。

## 本地开发

直接启动静态服务器：

```bash
python -m http.server 8080
```

或使用平台 CLI：

```bash
npx wrangler dev --config wrangler.worker.toml   # Cloudflare Workers（含 /proxy）
npx wrangler pages dev . --port 8080             # Cloudflare Pages
npx edgeone makers dev                           # EdgeOne Makers，默认 8088 端口（需先登录）
```

打开 `http://localhost:8080`（EdgeOne CLI 为 `http://localhost:8088`）。

**ES Modules 受同源策略限制，不能直接以 `file://` 协议打开 `index.html`。**

## 浏览器兼容性

| 功能 | 依赖 | 兼容性 |
| --- | --- | --- |
| 基础播放与下载 | ES Modules / Fetch / AbortController | 全部现代浏览器 |
| 流式落盘 | File System Access API | Chromium 86+（Firefox / Safari 不支持） |
| IndexedDB 句柄持久化 | IndexedDB + 结构化克隆 | 同 File System Access API |
| 百科缓存 | IndexedDB + Web Worker（module） | 现代浏览器（Safari 15+） |
| FLAC 标签写入 | 手写解析器 | 全部现代浏览器 |
| MP3 标签写入 | `browser-id3-writer` | 全部现代浏览器 |
| MV 播放 | H.264 / MP4 解码 | 现代浏览器（Safari 的 `playsInline` 行为不同） |
| Media Session | Media Session API | Chrome 73+ / Safari 15+，Firefox 支持不完整 |
| 音频效果 | Web Audio API + `createMediaElementSource` | 全部现代浏览器，跨域音频需 CORS 或代理 |
| 分享图 | Canvas 2D + `navigator.share`（可选） | 全部现代浏览器，`navigator.share` 仅移动端 / Safari |

## 数据持久化

### localStorage

| 键 | 内容 | 生命周期 |
| --- | --- | --- |
| `meting-app-state` | 设置、队列、下载列表、任务快照、筛选树、侧边栏展开状态、收藏页签、账户信息 | 长期，手动清除 |
| `meting-detail-meta` | 详情页元信息缓存（最多 100 条） | 长期，超出后淘汰最旧 |
| `mscd-about-read-version` | 已读「关于本站」的版本号 | 长期 |

`meting-app-state` 的 `filter` 字段除固定键（`search` / `queue` / `downloads` / `liked`）外，还可能有动态键 `playlist:<id>`（歌单详情页的筛选树）。

### IndexedDB

| 数据库 | Object Store | 内容 | 生命周期 |
| --- | --- | --- | --- |
| `mscd-wiki` | `songWiki` | 百科数据缓存 | 成功 7 天 / 失败 1 小时 |
| `mscd-fs` | `handles` → `download-dir` | File System Access 目录句柄 | 长期，手动清除 |
| `mscd-history` | `batches` / `tracks` | 下载历史 | 长期，手动清除 |

## 免责声明

- 本项目仅用于前端技术学习，**严禁用于任何商业用途或大规模公开提供服务**。
- 请尊重音乐版权。因使用本项目产生的任何版权纠纷、流量费用及法律风险，与本项目作者无关。

---

Made with ♡ by ENA