import { handleProxyRequest } from './functions/_proxy-core.js';

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (url.pathname === '/proxy' || url.pathname.startsWith('/proxy/')) {
            return handleProxyRequest(request, env || {}, ctx);
        }
        if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
            return env.ASSETS.fetch(request);
        }
        return new Response('Not Found', { status: 404 });
    },
};
