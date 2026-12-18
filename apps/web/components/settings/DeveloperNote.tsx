'use client';

import { useLocale, useTranslate } from '@trading/core/react';
import { otherLocale } from '@trading/translations';
import Link from 'next/link';
import { switchLocale } from '@/app/actions';
import { DISCOVER_PATH } from '@/lib/listPreset';
import { ChevronIcon } from '../icons';
import { BREAK_IT_ID } from './DeveloperSettings';
import { SettingsSection } from './SettingsSection';

const ROW =
    'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start -outline-offset-2 hover:bg-surface-sunken';

function TourText({ title, body }: { title: string; body: string }) {
    return (
        <>
            <span className="min-w-0 flex-1">
                <span className="block">{title}</span>
                <span className="block text-[14px] leading-5 text-text-weak">{body}</span>
            </span>
            <ChevronIcon
                direction="forward"
                width={20}
                height={20}
                className="shrink-0 text-text-weak rtl:-scale-x-100"
            />
        </>
    );
}

export function DeveloperNote() {
    const t = useTranslate();
    const locale = useLocale();

    return (
        <SettingsSection label={t('note.title')}>
            <div className="flex flex-col gap-3 px-4 py-4">
                <p>{t('note.p1')}</p>
                <p>{t('note.p2')}</p>
            </div>
            <a
                href={`#${BREAK_IT_ID}`}
                onClick={() => document.getElementById(BREAK_IT_ID)?.focus()}
                className={ROW}
            >
                <TourText title={t('tour.breakTitle')} body={t('tour.breakBody')} />
            </a>
            <form action={switchLocale}>
                <input type="hidden" name="locale" value={otherLocale(locale)} />
                <button type="submit" className={ROW}>
                    <TourText title={t('tour.languageTitle')} body={t('tour.languageBody')} />
                </button>
            </form>
            <Link href={DISCOVER_PATH} className={ROW}>
                <TourText title={t('tour.searchTitle')} body={t('tour.searchBody')} />
            </Link>
            <p className="px-4 py-3 text-end text-[14px] leading-5 text-text-weak">
                {t('note.sign')}
            </p>
        </SettingsSection>
    );
}
