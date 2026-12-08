import { NextResponse, type NextRequest } from 'next/server';
import { getGoogleAccessToken } from '@/lib/server-auth';

/**
 * A short-lived Google access token for Google's file picker, which runs in
 * the browser and needs one. This is the only place the token leaves the
 * server. Its scope is drive.file: it reaches only files this app created or
 * the user picked, and it expires within an hour.
 */
export async function POST(req: NextRequest) {
    // Same-origin only: browsers send Origin on cross-site POSTs.
    const origin = req.headers.get('origin');
    if (origin && origin !== req.nextUrl.origin) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const auth = await getGoogleAccessToken(req);
    if (!auth.ok) {
        return NextResponse.json({ error: 'Please sign in again', code: auth.code }, { status: auth.status });
    }
    return NextResponse.json(
        { data: { accessToken: auth.accessToken } },
        { headers: { 'Cache-Control': 'no-store' } },
    );
}
