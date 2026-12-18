import { colors } from '@trading/tokens';
import type { MetadataRoute } from 'next';
import { getTranslator } from '@/lib/locale';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const t = await getTranslator();

    return {
        name: 'Numo',
        short_name: 'Numo',
        description: t('meta.description'),
        start_url: '/',
        display: 'standalone',
        background_color: colors.light.background,
        theme_color: colors.light.background,
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
    };
}
