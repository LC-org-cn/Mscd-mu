import { handleProxyRequest } from '../functions/_proxy-core.js';

export async function onRequest(context) {
    return handleProxyRequest(context.request, context.env || {}, context);
}
