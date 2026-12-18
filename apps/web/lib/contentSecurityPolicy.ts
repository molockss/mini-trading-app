import { createHash } from 'node:crypto';
import { publicApiUrl, publicWsUrl, vitalsUrl } from './env';
import { themeBootScript } from './themeScript';

const development = process.env.NODE_ENV === 'development';
const themeBootHash = createHash('sha256').update(themeBootScript).digest('base64');
const origin = (url: string) => new URL(url).origin;

export function contentSecurityPolicy(nonce: string): string {
    const connect = [
        origin(publicApiUrl),
        origin(publicWsUrl),
        ...(vitalsUrl ? [origin(vitalsUrl)] : [])
    ];
    const directives = {
        'default-src': ["'self'"],
        'script-src': [
            "'self'",
            `'nonce-${nonce}'`,
            `'sha256-${themeBootHash}'`,
            ...(development ? ["'unsafe-eval'"] : [])
        ],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:'],
        'font-src': ["'self'"],
        'connect-src': ["'self'", ...new Set(connect)],
        'frame-ancestors': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'object-src': ["'none'"]
    };
    return Object.entries(directives)
        .map(([name, values]) => `${name} ${values.join(' ')}`)
        .join('; ');
}
