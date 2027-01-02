import { config } from '../config.js';

const CORS_METHODS = 'GET, HEAD, OPTIONS';
const CORS_ALLOW_HEADERS = 'Range, If-Range, Content-Type, Accept';
const CORS_EXPOSE_HEADERS = 'Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Encoding, Last-Modified, ETag';
const RATE_LIMIT_CACHE = 'mscd-proxy-ratelimit';
const RATE_LIMIT_ORIGIN = 'https://mscd-proxy-ratelimit.invalid';
const FETCH_TIMEOUT_MS = 15000;

const DEFAULT_ALLOWED_HOSTS = ['.music.126.net'];

const DEFAULT_BLOCKED_IPS = [
    '103.199.103.204',
    '203.168.131.145',
    '185.22.154.202',
    '45.144.174.100',
    '2a00:b700::3:16d',
    '161.248.14.242',
];

const ALLOWED_CONTENT_TYPES = [
    'application/json',
    'text/plain',
    'audio/',
    'image/',
    'video/',
    'application/octet-stream',
    'binary/octet-stream',
    'application/vnd.apple.mpegurl',
    'application/x-mpegurl',
];

const PASS_THROUGH_HEADERS = [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges',
    'last-modified',
    'etag',
    'cache-control',
    'expires',
];

const memoryCounters = new Map();

export async function handleProxyRequest(request, env = {}, context = {}) {
    const method = (request.method || 'GET').toUpperCase();
    const allowedOrigins = getAllowedOrigins(request, env);
    const originCheck = checkBrowserOrigin(request, allowedOrigins);
    if (!originCheck.ok) {
        return jsonError('Forbidden origin.', 403, '');
    }
    const corsOrigin = originCheck.corsOrigin;

    if (method === 'OPTIONS') {
        return new Response(null, {
            status: 204,
            headers: {
                ...corsHeaders(corsOrigin),
                Allow: CORS_METHODS,
                'Access-Control-Allow-Methods': CORS_METHODS,
                'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
                'Cache-Control': 'no-store',
            },
        });
    }

    if (method !== 'GET' && method !== 'HEAD') {
        return jsonError('Method not allowed.', 405, corsOrigin, { Allow: CORS_METHODS });
    }

    const clientIp = getClientIp(request);
    const blockedIps = new Set(DEFAULT_BLOCKED_IPS);
    for (const ip of splitList(env && env.PROXY_BLOCKED_IPS)) {
        blockedIps.add(ip.toLowerCase());
    }
    if (blockedIps.has(clientIp)) {
        return jsonError('Forbidden.', 403, corsOrigin);
    }

    const rate = await checkRateLimits(clientIp, env);
    if (!rate.ok) {
        return jsonError('Too many requests.', 429, corsOrigin, { 'Retry-After': String(rate.retryAfter || 60) });
    }

    const parsed = parseTargetUrl(request);
    if (parsed.error) {
        return jsonError(parsed.error, parsed.status, corsOrigin);
    }

    const allowedHosts = buildAllowedHosts(env);
    if (!isHostAllowed(parsed.host, allowedHosts)) {
        return jsonError('Host not allowed.', 403, corsOrigin);
    }

    const fetchHeaders = {
        Accept: '*/*',
        'Accept-Encoding': 'identity',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
    };
    const rangeHeader = request.headers.get('range');
    if (rangeHeader) fetchHeaders.Range = rangeHeader;
    const ifRangeHeader = request.headers.get('if-range');
    if (ifRangeHeader) fetchHeaders['If-Range'] = ifRangeHeader;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let upstreamRes;
    try {
        upstreamRes = await fetch(parsed.targetUrl.toString(), {
            method: method === 'HEAD' ? 'HEAD' : 'GET',
            headers: fetchHeaders,
            redirect: 'manual',
            signal: controller.signal,
        });
    } catch (e) {
        clearTimeout(timer);
        return jsonError('Fetch error: ' + (e && e.message ? e.message : String(e)), 502, corsOrigin);
    }
    clearTimeout(timer);

    if ([301, 302, 303, 307, 308].includes(upstreamRes.status)) {
        return jsonError('Redirects to another URL are not allowed.', 502, corsOrigin);
    }

    const contentType = (upstreamRes.headers.get('content-type') || '').toLowerCase();
    if (contentType && !isAllowedContentType(contentType)) {
        return jsonError('Blocked content type.', 502, corsOrigin);
    }

    const maxBytes = envInt(env, 'PROXY_MAX_RESPONSE_BYTES', 200 * 1024 * 1024);
    const contentLength = Number(upstreamRes.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        return jsonError('Response too large.', 413, corsOrigin);
    }

    const responseHeaders = {
        ...corsHeaders(corsOrigin),
        'X-Content-Type-Options': 'nosniff',
    };
    for (const name of PASS_THROUGH_HEADERS) {
        const value = upstreamRes.headers.get(name);
        if (value) responseHeaders[name] = value;
    }

    return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: responseHeaders,
    });
}

function corsHeaders(corsOrigin) {
    if (!corsOrigin) return {};
    return {
        'Access-Control-Allow-Origin': corsOrigin,
        'Access-Control-Allow-Methods': CORS_METHODS,
        'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
        'Access-Control-Expose-Headers': CORS_EXPOSE_HEADERS,
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
    };
}

function jsonError(message, status, corsOrigin, extraHeaders) {
    return new Response(JSON.stringify({ error: message }), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            ...corsHeaders(corsOrigin),
            ...(extraHeaders || {}),
        },
    });
}

function splitList(value) {
    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

function envInt(env, name, fallback) {
    const raw = env && env[name];
    if (raw === undefined || raw === null || raw === '') return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

function buildAllowedHosts(env) {
    const hosts = new Set(DEFAULT_ALLOWED_HOSTS);
    const addFromUrl = (value) => {
        if (!value) return;
        try {
            const host = new URL(value).hostname.toLowerCase().replace(/\.$/, '');
            if (host) hosts.add(host);
        } catch {}
    };
    addFromUrl(config.backend);
    for (const backend of Object.values(config.backends || {})) {
        addFromUrl(backend && backend.base);
        for (const fallback of (Array.isArray(backend?.fallbacks) ? backend.fallbacks : [])) {
            addFromUrl(fallback);
        }
    }
    addFromUrl(config.wiki && config.wiki.summaryApi);
    addFromUrl(config.wiki && config.wiki.detailApi);
    const configHosts = Array.isArray(config.proxyAllowedHosts) ? config.proxyAllowedHosts : [];
    for (const entry of configHosts) {
        const host = String(entry || '').trim().toLowerCase();
        if (host) hosts.add(host);
    }
    for (const entry of splitList(env && env.PROXY_ALLOWED_HOSTS)) {
        hosts.add(entry.toLowerCase());
    }
    return hosts;
}

function isHostAllowed(hostname, allowedHosts) {
    const host = hostname.toLowerCase().replace(/\.$/, '');
    if (!host) return false;
    for (const entry of allowedHosts) {
        if (entry.startsWith('.')) {
            if (host.length > entry.length && host.endsWith(entry)) return true;
        } else if (host === entry) {
            return true;
        }
    }
    return false;
}

function getAllowedOrigins(request, env) {
    const origins = new Set();
    try {
        origins.add(new URL(request.url).origin);
    } catch {}
    const configOrigins = Array.isArray(config.proxyAllowedOrigins) ? config.proxyAllowedOrigins : [];
    for (const entry of configOrigins) {
        try {
            origins.add(new URL(entry).origin);
        } catch {}
    }
    for (const entry of splitList(env && env.PROXY_ALLOWED_ORIGINS)) {
        try {
            origins.add(new URL(entry).origin);
        } catch {}
    }
    return origins;
}

function checkBrowserOrigin(request, allowedOrigins) {
    let selfOrigin = '';
    try {
        selfOrigin = new URL(request.url).origin;
    } catch {}

    const origin = request.headers.get('origin');
    const fetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase();

    if (origin && origin !== 'null' && allowedOrigins.has(origin)) {
        return { ok: true, corsOrigin: origin === selfOrigin ? '' : origin };
    }

    if (fetchSite === 'same-origin') {
        return { ok: true, corsOrigin: '' };
    }

    if (fetchSite === 'cross-site') {
        return { ok: false, corsOrigin: '' };
    }

    if (origin) {
        if (origin === 'null' || !allowedOrigins.has(origin)) {
            return { ok: false, corsOrigin: '' };
        }
        return { ok: true, corsOrigin: origin === selfOrigin ? '' : origin };
    }

    const referer = request.headers.get('referer');
    if (referer) {
        try {
            if (!allowedOrigins.has(new URL(referer).origin)) {
                return { ok: false, corsOrigin: '' };
            }
        } catch {
            return { ok: false, corsOrigin: '' };
        }
    }

    return { ok: true, corsOrigin: '' };
}

function getClientIp(request) {
    const eo = request.eo;
    if (eo && typeof eo.clientIp === 'string' && eo.clientIp) {
        return eo.clientIp.trim().toLowerCase();
    }
    const headers = request.headers;
    const cfIp = headers.get('cf-connecting-ip');
    if (cfIp) return cfIp.trim().toLowerCase();
    const eoIp = headers.get('eo-connecting-ip');
    if (eoIp) return eoIp.trim().toLowerCase();
    const forwarded = headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim().toLowerCase();
    return 'unknown';
}

function parseTargetUrl(request) {
    const incomingUrl = new URL(request.url);
    const rawQuery = incomingUrl.href.split('?')[1] || '';
    const urlMatch = rawQuery.match(/(?:^|&)url=(.*)/s);
    if (!urlMatch || !urlMatch[1]) {
        return { error: 'Missing target URL.', status: 400 };
    }

    let target;
    try {
        target = decodeURIComponent(urlMatch[1]);
    } catch {
        target = urlMatch[1];
    }

    if (!target || target.length > 4096) {
        return { error: 'Invalid target URL.', status: 400 };
    }

    let targetUrl;
    try {
        targetUrl = new URL(target);
    } catch {
        return { error: 'Invalid target URL.', status: 400 };
    }

    if (targetUrl.username || targetUrl.password) {
        return { error: 'Blocked URL.', status: 403 };
    }

    if (targetUrl.protocol === 'http:') {
        targetUrl.protocol = 'https:';
    } else if (targetUrl.protocol !== 'https:') {
        return { error: 'Blocked URL.', status: 403 };
    }

    if (targetUrl.port && targetUrl.port !== '443') {
        return { error: 'Blocked URL.', status: 403 };
    }

    const host = targetUrl.hostname.toLowerCase().replace(/\.$/, '');
    if (isLocalAddress(host)) {
        return { error: 'Blocked URL.', status: 403 };
    }

    const selfHost = incomingUrl.hostname.toLowerCase().replace(/\.$/, '');
    if (host === selfHost) {
        return { error: 'Blocked URL.', status: 403 };
    }

    return { targetUrl, host };
}

function isLocalAddress(hostname) {
    if (!hostname) return true;
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (host === 'localhost' || host.endsWith('.localhost')) return true;
    if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.home.arpa')) return true;
    if (/^(0|127)\.\d+\.\d+\.\d+$/.test(host)) return true;
    if (/^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)\d+\.\d+/.test(host)) return true;
    if (/^0x[0-9a-f]+$/.test(host) || /^\d+$/.test(host)) return true;
    if (host === '::' || host === '::1' || /^0*:0*:0*:0*:0*:0*:0*:0*1?$/.test(host)) return true;
    if (/^::ffff:/.test(host)) return true;
    if (/^(fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:)/.test(host)) return true;
    return false;
}

function isAllowedContentType(contentType) {
    const type = contentType.split(';')[0].trim();
    if (!type) return false;
    return ALLOWED_CONTENT_TYPES.some((allowed) => {
        return allowed.endsWith('/') ? type.startsWith(allowed) : type === allowed;
    });
}

async function getRateLimitCache() {
    try {
        if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
            return await caches.open(RATE_LIMIT_CACHE);
        }
    } catch {}
    return null;
}

async function bumpCounter(cache, key, windowSec) {
    const windowId = Math.floor(Date.now() / (windowSec * 1000));
    const url = `${RATE_LIMIT_ORIGIN}/${key}/${windowId}`;

    if (cache) {
        try {
            const cacheKey = new Request(url, { method: 'GET' });
            let count = 0;
            try {
                const hit = await cache.match(cacheKey);
                if (hit) count = Number(await hit.text()) || 0;
            } catch {}
            count += 1;
            try {
                await cache.put(cacheKey, new Response(String(count), {
                    status: 200,
                    headers: {
                        'Content-Type': 'text/plain',
                        'Cache-Control': `max-age=${windowSec}`,
                    },
                }));
            } catch {}
            return count;
        } catch {}
    }

    const now = Date.now();
    const memKey = `${key}:${windowId}`;
    const entry = memoryCounters.get(memKey);
    const count = (entry && entry.expiresAt > now ? entry.count : 0) + 1;
    memoryCounters.set(memKey, { count, expiresAt: now + windowSec * 1000 });
    if (memoryCounters.size > 5000) {
        for (const [k, v] of memoryCounters) {
            if (v.expiresAt <= now) memoryCounters.delete(k);
        }
    }
    return count;
}

async function checkRateLimits(clientIp, env) {
    const perMinute = envInt(env, 'PROXY_RATE_LIMIT_PER_MINUTE', 1200);
    const perDay = envInt(env, 'PROXY_RATE_LIMIT_PER_DAY', 20000);
    const globalPerMinute = envInt(env, 'PROXY_GLOBAL_RATE_LIMIT_PER_MINUTE', 3000);
    const cache = await getRateLimitCache();
    const ipKey = encodeURIComponent(clientIp);

    if (perMinute > 0) {
        const count = await bumpCounter(cache, `ip:${ipKey}:m`, 60);
        if (count > perMinute) return { ok: false, retryAfter: 60 };
    }
    if (perDay > 0) {
        const count = await bumpCounter(cache, `ip:${ipKey}:d`, 86400);
        if (count > perDay) return { ok: false, retryAfter: 3600 };
    }
    if (globalPerMinute > 0) {
        const count = await bumpCounter(cache, 'global:m', 60);
        if (count > globalPerMinute) return { ok: false, retryAfter: 60 };
    }
    return { ok: true };
}
