import 'server-only';
import { cookies } from 'next/headers';
import { NEW_INVESTOR_COOKIE, NEW_INVESTOR_ON } from './newInvestor';

export async function newInvestorPreviewOn(): Promise<boolean> {
    return (await cookies()).get(NEW_INVESTOR_COOKIE)?.value === NEW_INVESTOR_ON;
}
