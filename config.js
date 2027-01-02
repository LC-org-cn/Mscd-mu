export const config = {
    backend: 'https://api.qijieya.cn/meting/',
    proxy: '/proxy?url=',
    // 额外允许代理的目标主机（如自建反代 CDN 域名），支持 '.example.com' 匹配子域名
    // 已预置 AxisNow 反代 CDN 域名（含子域名）
    proxyAllowedHosts: [
        'alidns-3.com',
        '.alidns-3.com',
        'alidns-2.com',
        '.alidns-2.com',
    ],
    // 额外允许跨域调用代理的站点 Origin（站点本身挂在反代 CDN 后面时通常不需要）
    proxyAllowedOrigins: [],

    backends: {
        meting: {
            base: 'https://api.qijieya.cn/meting/',
            // 主源响应异常或取址失败时按顺序回退；原地址与请求方式保持不变
            fallbacks: ['https://meting.api.legspcpd.asia/api'],
        },
        netease: {
            base: 'https://zm.wwoyun.cn/',
        },
    },

    wiki: {
        summaryApi: 'https://zm.wwoyun.cn/song/wiki/summary',
        detailApi: 'https://zm.wwoyun.cn/song/detail',
    },

    services: {
        search: 'netease',
        song: 'meting',
        url: 'meting',
        lyric: 'meting',
        album: 'netease',
        playlist: 'netease',
        artist: 'netease',
        user: 'netease',
        mv: 'netease',
        simi: 'netease',
        suggest: 'netease',
    },

    timeout: 15000,
    retry: {
        maxRetries: 3,
        baseDelay: 1000,
    },
    quality: {
        levels: [
            { id: 128, label: '标准' },
            { id: 192, label: '较高' },
            { id: 320, label: 'HQ' },
            { id: 2000, label: '无损' },
        ],
        default: 320,
        download: 320,
    },
    mv: {
        levels: [
            { br: 480, label: '480P' },
            { br: 720, label: '720P' },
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
        themeColor: '',
        defaultTheme: 'mono',
        themeManifest: 'themes/index.json',
    
    },

    about: {
        version: '2026-10-05',
        content: `
感谢使用本项目！如果有什么问题或者建议的新功能，您可以：

- 加入MSCD用户QQ群：**1128651874**
- 联系站长QQ：**409894128**

站长主页：[Ena](https://enashpinal.pages.dev)
项目地址：[ENA-QWQ/MSCD](https://github.com/ENA-QWQ/MSCD)

## 声明

- **本项目仅用于前端技术学习，严禁用于任何商业用途或大规模公开提供服务。**
- **请尊重音乐版权。因使用本项目产生的任何版权纠纷、流量费用及法律风险，与本项目作者无关。**
`,
    },
};