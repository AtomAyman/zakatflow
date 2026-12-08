import { withStorage } from '@/lib/storage/server';
import { parseFileId } from '@/lib/storage/validate';
import { StorageError } from '@/lib/storage/types';

/**
 * Open a sheet and return all its data. With no fileId: find or create the
 * user's own sheet (upgrading it if needed). With a fileId: open the sheet of
 * someone the user manages or who shared theirs.
 */
export const POST = withStorage(async (provider, req) => {
    const body = await req.json().catch(() => ({}));
    if (body?.fileId === undefined || body?.fileId === null) return provider.load();
    const fileId = parseFileId(body.fileId);
    if (!fileId) throw new StorageError('INVALID', 'Malformed file id');
    return provider.load(fileId);
});
