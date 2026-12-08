import { withStorage } from '@/lib/storage/server';
import { StorageError } from '@/lib/storage/types';

/** People whose Zakat this user can open (not counting themselves). */
export const GET = withStorage((provider) => provider.listPeople());

/** Create a sheet for someone this user manages. Body: { name } */
export const POST = withStorage(async (provider, req) => {
    const body = await req.json().catch(() => null);
    if (typeof body?.name !== 'string' || !body.name.trim()) {
        throw new StorageError('INVALID', 'Please enter a name.');
    }
    return provider.createPerson(body.name);
});
