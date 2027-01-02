const RIPPLE_TARGETS = [
    'button',
    '.side-nav a',
    '.song-row',
    '.collection-card',
    '.toplist-podium__item',
    '.side-tree-node',
    '.queue-panel__row',
    '.player-info',
    '.ena-select',
].join(',');

const SKIP_TARGETS = 'input, select, textarea, label, .song-select, [data-no-ripple]';

function prefersReducedMotion() {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createRipple(event, target) {
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true' || target.classList.contains('is-disabled')) return;
    if (target.tagName === 'SELECT' || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const style = getComputedStyle(target);
    if (style.position === 'static') target.style.position = 'relative';

    const host = document.createElement('span');
    host.className = 'ui-ripple-host';
    const ripple = document.createElement('span');
    ripple.className = 'ui-ripple';

    const size = Math.max(rect.width, rect.height) * 1.8;
    const x = (event.clientX ?? rect.left + rect.width / 2) - rect.left;
    const y = (event.clientY ?? rect.top + rect.height / 2) - rect.top;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x - size / 2}px`;
    ripple.style.top = `${y - size / 2}px`;

    host.appendChild(ripple);
    target.appendChild(host);

    const cleanup = () => host.remove();
    ripple.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 700);
}

function initRipple() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', (event) => {
        if (prefersReducedMotion()) return;
        if (event.button !== undefined && event.button !== 0) return;
        const rawTarget = event.target instanceof Element ? event.target : null;
        if (!rawTarget) return;
        if (rawTarget.closest(SKIP_TARGETS)) return;
        const target = rawTarget.closest(RIPPLE_TARGETS);
        if (!target) return;
        createRipple(event, target);
    }, { passive: true });
}

function initThemeEnter() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const root = document.documentElement;
    let timer = null;
    let lastTheme = root.getAttribute('data-theme') || '';
    const observer = new MutationObserver(() => {
        const theme = root.getAttribute('data-theme') || '';
        if (!theme || theme === lastTheme) return;
        lastTheme = theme;
        if (prefersReducedMotion()) return;
        root.classList.remove('ui-theme-enter');
        void root.offsetWidth;
        root.classList.add('ui-theme-enter');
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            root.classList.remove('ui-theme-enter');
            timer = null;
        }, 420);
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
}

export function initUiMotion() {
    initRipple();
    initThemeEnter();
}

