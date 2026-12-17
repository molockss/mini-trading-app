import 'server-only';
import type { DehydratedState } from '@tanstack/react-query';
import { QueryClient, dehydrate } from '@tanstack/react-query';

export async function prefetched(
    prefetch: (queryClient: QueryClient) => Promise<unknown>
): Promise<DehydratedState> {
    const queryClient = new QueryClient();
    await prefetch(queryClient);
    return dehydrate(queryClient);
}
