import type { NextConfig } from 'next';

const production = process.env.NODE_ENV === 'production';

const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ...(production
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
        : [])
];

const config: NextConfig = {
    distDir: process.env.NEXT_DIST_DIR ?? '.next',
    poweredByHeader: false,
    reactCompiler: true,
    devIndicators: false,
    typedRoutes: true,
    transpilePackages: ['@trading/core', '@trading/tokens', '@trading/translations'],
    headers: async () => [{ source: '/:path*', headers: securityHeaders }]
};

export default config;
