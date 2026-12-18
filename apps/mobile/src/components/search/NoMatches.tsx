import { useTranslate } from '@trading/core/react';
import { Message } from '../States';

interface NoMatchesProps {
    query: string;
    suggestion: string | undefined;
    onSuggest: (name: string) => void;
}

export function NoMatches({ query, suggestion, onSuggest }: NoMatchesProps) {
    const t = useTranslate();
    const title = t('list.noMatchesFor', { query });

    if (suggestion === undefined) {
        return <Message title={title} description={t('discover.tryTicker')} />;
    }
    return (
        <Message
            title={title}
            actionLabel={t('discover.didYouMean', { name: suggestion })}
            onAction={() => onSuggest(suggestion)}
        />
    );
}
