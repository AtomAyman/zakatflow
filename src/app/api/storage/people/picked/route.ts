import { withStorage } from '@/lib/storage/server';
import { parseFileId } from '@/lib/storage/validate';
import { StorageError } from '@/lib/storage/types';

/** Check a sheet picked in Google's file picker is someone's Zakatfolio sheet. Body: { fileId } */
export const POST = withStorage(async (provider, req) => {
    const fileId = parseFileId((await req.json().catch(() => null))?.fileId);
    if (!fileId) throw new StorageError('INVALID', 'Malformed file id');
    return provider.checkPicked(fileId);
});
