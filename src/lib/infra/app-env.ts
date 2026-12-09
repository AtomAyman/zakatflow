/**
 * Which environment this code is running in.
 *
 *   production  zakatfolio.com, built from `main`
 *   staging     staging.zakatfolio.com, built from the `staging` branch
 *   preview     a pull request preview
 *   development a laptop
 *
 * APP_ENV wins when set, so a non-Vercel host (Cloudflare Workers later) can
 * say which environment it is. On Vercel it is worked out from the variables
 * Vercel sets on every build and function.
 *
 * Kept free of Node-only imports so the browser bundle and the edge runtime
 * can use it too.
 */
export type AppEnv = 'production' | 'staging' | 'preview' | 'development';

const KNOWN: readonly AppEnv[] = ['production', 'staging', 'preview', 'development'];

type EnvLike = Record<string, string | undefined>;

export function resolveAppEnv(env: EnvLike): AppEnv {
    const explicit = (env.APP_ENV ?? env.NEXT_PUBLIC_APP_ENV)?.trim().toLowerCase();
    if (explicit && (KNOWN as readonly string[]).includes(explicit)) return explicit as AppEnv;

    const vercelEnv = env.VERCEL_ENV ?? env.NEXT_PUBLIC_VERCEL_ENV;
    const branch = env.VERCEL_GIT_COMMIT_REF ?? env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF;
    if (vercelEnv === 'production') return 'production';
    if (vercelEnv === 'preview') return branch === 'staging' ? 'staging' : 'preview';
    return 'development';
}

export const appEnv = (): AppEnv => resolveAppEnv(process.env);

export const isProduction = (): boolean => appEnv() === 'production';

/** Short commit id of this build, when the host provides one. */
export const buildCommit = (): string | null =>
    (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7) || null;
