import { createClient } from '@libsql/client';
import { appEnv, buildCommit } from '@/lib/infra/app-env';

/**
 * GET /api/health, for uptime monitors (Better Stack) and post-deploy checks.
 *
 * 200 when the app is serving and its database answers (or has none set up),
 * 503 when the database is configured but unreachable. Says nothing about
 * users or data.
 */

export const dynamic = 'force-dynamic';

async function checkDatabase(): Promise<'ok' | 'not_configured' | 'error'> {
    const url = process.env.TURSO_DATABASE_URL;
    if (!url) return 'not_configured';
    try {
        const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
        await Promise.race([
            client.execute('SELECT 1'),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
        ]);
        client.close();
        return 'ok';
    } catch (err) {
        console.error('Health check: database error:', err instanceof Error ? err.message : err);
        return 'error';
    }
}

export async function GET() {
    const database = await checkDatabase();
    const ok = database !== 'error';
    return Response.json(
        { status: ok ? 'ok' : 'degraded', env: appEnv(), commit: buildCommit(), checks: { database } },
        { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
    );
}
