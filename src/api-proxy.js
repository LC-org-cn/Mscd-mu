import { config } from '../config.js';
import { store } from './store.js';

export function shouldUseApiProxy() {
    if (!config.proxy) return false;
    try {
        const settings = store.get().settings;
        return !settings || settings.apiProxy !== false;
    } catch {
        return true;
    }
}

export function applyApiProxy(url) {
    if (!url) return url;
    if (!config.proxy) return url;
    if (url.startsWith(config.proxy)) return url;
    if (!shouldUseApiProxy()) return url;
    return config.proxy + encodeURIComponent(url);
}
