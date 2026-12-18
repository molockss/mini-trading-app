'use server';

import { parseLocale } from '@trading/translations';
import type { Route } from 'next';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PREFERENCE_COOKIE } from '@/lib/cookieOptions';
import { LOCALE_COOKIE } from '@/lib/localeCookie';
import { NEW_INVESTOR_COOKIE, NEW_INVESTOR_ON } from '@/lib/newInvestor';

export async function switchLocale(formData: FormData) {
    const locale = parseLocale(String(formData.get('locale')));
    if (!locale) return;
    (await cookies()).set(LOCALE_COOKIE, locale, PREFERENCE_COOKIE);
    const referer = (await headers()).get('referer');
    const back = referer ? new URL(referer) : undefined;
    redirect((back ? `${back.pathname}${back.search}` : '/') as Route);
}

export async function setNewInvestorPreview(on: boolean) {
    const store = await cookies();
    if (on) {
        store.set(NEW_INVESTOR_COOKIE, NEW_INVESTOR_ON, PREFERENCE_COOKIE);
    } else {
        store.delete(NEW_INVESTOR_COOKIE);
    }
}
