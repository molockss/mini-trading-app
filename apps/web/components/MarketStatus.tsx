import { ConnectionStatus } from './ConnectionStatus';

export function MarketStatus() {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-full bg-surface-sunken px-2.5 text-[14px] leading-5 font-medium text-text-weak">
                Simulated market
            </span>
            <ConnectionStatus />
        </div>
    );
}
