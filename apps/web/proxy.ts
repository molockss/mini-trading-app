import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { contentSecurityPolicy } from '@/lib/contentSecurityPolicy';

const HEADER = 'content-security-policy';

export function proxy(request: NextRequest) {
    const policy = contentSecurityPolicy(btoa(crypto.randomUUID()));
    const headers = new Headers(request.headers);
    headers.set(HEADER, policy);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set(HEADER, policy);
    return response;
}

export const config = {
    matcher: [
        {
            source: '/((?!_next/static|_next/image|icon.svg|manifest.webmanifest).*)',
            missing: [{ type: 'header', key: 'next-router-prefetch' }]
        }
    ]
};
