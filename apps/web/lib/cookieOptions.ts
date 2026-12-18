const YEAR_SECONDS = 60 * 60 * 24 * 365;

export const PREFERENCE_COOKIE = {
    path: '/',
    maxAge: YEAR_SECONDS,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
} as const;
