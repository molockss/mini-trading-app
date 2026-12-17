import { useTranslate } from '@trading/core/react';
import { listEndLabel } from '@/lib/listLabels';
import { Message, Note, SkeletonRows } from '../States';

interface ListFooterProps {
    loadingMore: boolean;
    moreFailed: boolean;
    onRetry: () => void;
    endCount: number | undefined;
}

const LOADING_ROWS = 3;

export function ListFooter({ loadingMore, moreFailed, onRetry, endCount }: ListFooterProps) {
    const t = useTranslate();

    if (loadingMore) return <SkeletonRows rows={LOADING_ROWS} label={t('list.loadingMore')} />;
    if (moreFailed) {
        return (
            <Message title={t('error.prices')} actionLabel={t('error.retry')} onAction={onRetry} />
        );
    }
    if (endCount) return <Note>{listEndLabel(endCount, t)}</Note>;
    return null;
}
