'use server';

import { parseLocale } from '@trading/translations';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOCALE_COOKIE } from '@/lib/localeCookie';
import { NEW_INVESTOR_COOKIE, NEW_INVESTOR_ON } from '@/lib/newInvestor';

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function switchLocale(formData: FormData) {
    const locale = parseLocale(String(formData.get('locale')));
    if (!locale) return;
    (await cookies()).set(LOCALE_COOKIE, locale, {
        path: '/',
        maxAge: YEAR_SECONDS,
        sameSite: 'lax'
    });
    const referer = (await headers()).get('referer');
    const back = referer ? new URL(referer) : undefined;
    redirect(back ? `${back.pathname}${back.search}` : '/');
}

export async function setNewInvestorPreview(on: boolean) {
    const store = await cookies();
    if (on) {
        store.set(NEW_INVESTOR_COOKIE, NEW_INVESTOR_ON, {
            path: '/',
            maxAge: YEAR_SECONDS,
            sameSite: 'lax'
        });
    } else {
        store.delete(NEW_INVESTOR_COOKIE);
    }
}
