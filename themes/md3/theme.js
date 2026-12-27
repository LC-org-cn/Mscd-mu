/* Material Design 3 主题脚本：根据种子颜色动态生成 MD3 色调板（OKLCH） */

const DEFAULT_SEED = '#6750A4';
const STYLE_ID = 'md3-seed-overrides';

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function normalizeHex(input) {
    let hex = String(input || '').trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return DEFAULT_SEED;
    return '#' + hex.toUpperCase();
}

function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function rgbToOklch(r, g, b) {
    const lr = srgbToLinear(r / 255);
    const lg = srgbToLinear(g / 255);
    const lb = srgbToLinear(b / 255);
    const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);
    const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
    const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
    const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
    const C = Math.sqrt(a * a + b_ * b_);
    let H = Math.atan2(b_, a) * 180 / Math.PI;
    if (H < 0) H += 360;
    return { L, C, H };
}

function oklchToLinearRgb(L, C, H) {
    const hr = H * Math.PI / 180;
    const a = C * Math.cos(hr);
    const b = C * Math.sin(hr);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ];
}

function inGamut(rgb) {
    return rgb.every((v) => v >= -0.0005 && v <= 1.0005);
}

function toneToLightness(tone) {
    const y = tone > 8 ? Math.pow((tone + 16) / 116, 3) : tone / 903.3;
    return Math.cbrt(y);
}

function oklchToHex(tone, chroma, hue) {
    const L = toneToLightness(tone);
    let rgb = oklchToLinearRgb(L, chroma, hue);
    if (!inGamut(rgb)) {
        let lo = 0;
        let hi = chroma;
        for (let i = 0; i < 24; i++) {
            const mid = (lo + hi) / 2;
            if (inGamut(oklchToLinearRgb(L, mid, hue))) lo = mid;
            else hi = mid;
        }
        rgb = oklchToLinearRgb(L, lo, hue);
    }
    const [r, g, b] = rgb.map((v) => Math.round(linearToSrgb(clamp(v, 0, 1)) * 255));
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function buildPalettes(seedHex) {
    const [r, g, b] = hexToRgb(seedHex);
    const seed = rgbToOklch(r, g, b);
    const primary = {
        h: seed.H,
        c: clamp(seed.C, 0.02, 0.16),
    };
    const secondary = {
        h: seed.H + 6,
        c: clamp(seed.C * 0.3, 0.015, 0.05),
    };
    const tertiary = {
        h: seed.H + 60,
        c: clamp(seed.C * 0.5, 0.03, 0.09),
    };
    const neutral = { h: seed.H + 8, c: 0.008 };
    const neutralVariant = { h: seed.H + 5, c: 0.02 };
    const error = { h: 28, c: 0.17 };

    const make = (palette) => {
        const tones = {};
        for (const tone of [0, 4, 6, 10, 12, 17, 20, 22, 24, 30, 40, 50, 60, 70, 80, 87, 90, 92, 94, 95, 96, 98, 99, 100]) {
            tones[tone] = oklchToHex(tone, palette.c, palette.h);
        }
        return tones;
    };

    return {
        P: make(primary),
        S: make(secondary),
        T: make(tertiary),
        N: make(neutral),
        NV: make(neutralVariant),
        E: make(error),
    };
}

function buildScheme(palettes, dark) {
    const { P, S, T, N, NV, E } = palettes;
    if (!dark) {
        return {
            'primary': P[40],
            'on-primary': P[100],
            'primary-container': P[90],
            'on-primary-container': P[10],
            'secondary': S[40],
            'on-secondary': S[100],
            'secondary-container': S[90],
            'on-secondary-container': S[10],
            'tertiary': T[40],
            'on-tertiary': T[100],
            'tertiary-container': T[90],
            'on-tertiary-container': T[10],
            'error': E[40],
            'on-error': E[100],
            'error-container': E[90],
            'on-error-container': E[10],
            'background': N[99],
            'on-background': N[10],
            'surface': N[99],
            'on-surface': N[10],
            'surface-variant': NV[90],
            'on-surface-variant': NV[30],
            'outline': NV[50],
            'outline-variant': NV[80],
            'inverse-surface': N[20],
            'inverse-on-surface': N[95],
            'inverse-primary': P[80],
            'surface-dim': N[87],
            'surface-bright': N[98],
            'surface-container-lowest': N[100],
            'surface-container-low': N[96],
            'surface-container': N[94],
            'surface-container-high': N[92],
            'surface-container-highest': N[90],
            'surface-tint': P[40],
        };
    }
    return {
        'primary': P[80],
        'on-primary': P[20],
        'primary-container': P[30],
        'on-primary-container': P[90],
        'secondary': S[80],
        'on-secondary': S[20],
        'secondary-container': S[30],
        'on-secondary-container': S[90],
        'tertiary': T[80],
        'on-tertiary': T[20],
        'tertiary-container': T[30],
        'on-tertiary-container': T[90],
        'error': E[80],
        'on-error': E[20],
        'error-container': E[30],
        'on-error-container': E[90],
        'background': N[6],
        'on-background': N[90],
        'surface': N[6],
        'on-surface': N[90],
        'surface-variant': NV[30],
        'on-surface-variant': NV[80],
        'outline': NV[60],
        'outline-variant': NV[30],
        'inverse-surface': N[90],
        'inverse-on-surface': N[20],
        'inverse-primary': P[40],
        'surface-dim': N[6],
        'surface-bright': N[24],
        'surface-container-lowest': N[4],
        'surface-container-low': N[10],
        'surface-container': N[12],
        'surface-container-high': N[17],
        'surface-container-highest': N[22],
        'surface-tint': P[80],
    };
}

function buildCss(seedHex) {
    const palettes = buildPalettes(seedHex);
    const block = (mode, dark) => {
        const scheme = buildScheme(palettes, dark);
        let css = ':root[data-theme="md3"][data-mode="' + mode + '"] {\n';
        for (const [role, value] of Object.entries(scheme)) {
            css += '    --md-sys-color-' + role + ': ' + value + ';\n';
        }
        css += '}\n';
        return css;
    };
    return block('light', false) + block('dark', true);
}

export function setup(context) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    document.head.appendChild(style);

    const apply = (settings) => {
        const seed = normalizeHex(settings && settings.seedColor);
        if (seed === DEFAULT_SEED) {
            style.textContent = '';
            return;
        }
        style.textContent = buildCss(seed);
    };

    apply(context.settings);

    const off = typeof context.onSettingsChange === 'function'
        ? context.onSettingsChange((event) => apply(event && event.settings))
        : null;

    return () => {
        if (off) off();
        if (style.parentNode) style.parentNode.removeChild(style);
    };
}
