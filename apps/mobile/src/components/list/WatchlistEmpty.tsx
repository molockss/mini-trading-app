import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { useTheme } from '@/lib/theme';
import { StarIcon } from '../icons';
import { Message } from '../States';
import { SuggestedStocks } from '../SuggestedStocks';

export function WatchlistEmpty() {
    const palette = useTheme();
    const t = useTranslate();

    return (
        <>
            <Message
                icon={<StarIcon color={palette.textWeak} size={32} />}
                title={t('watchlist.emptyTitle')}
                description={t('watchlist.emptyBody')}
                actionLabel={t('watchlist.browse')}
                onAction={() => router.navigate('/markets')}
            />
            <SuggestedStocks />
        </>
    );
}
