import Link from 'next/link';
import { getTranslator } from '@/lib/locale';

export default async function NotFound() {
    const t = await getTranslator();

    return (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
            <h1 className="text-[20px] leading-7 font-semibold">{t('notFound.title')}</h1>
            <p className="text-text-weak">{t('notFound.body')}</p>
            <Link
                href="/markets"
                className="mt-4 flex min-h-11 items-center rounded-full bg-primary px-5 text-[14px] leading-5 font-medium text-primary-foreground"
            >
                {t('notFound.back')}
            </Link>
        </div>
    );
}
