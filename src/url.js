// 封面等媒体地址来自第三方接口时可能仍是明文 HTTP，HTTPS 页面会拦截或自动升级。
export function upgradeToHttps(url) {
    if (typeof url !== 'string' || !url) return url;
    const value = url.trim();
    if (/^http:\/\//i.test(value)) return 'https://' + value.slice(7);
    if (value.startsWith('//')) return 'https:' + value;
    return value;
}
