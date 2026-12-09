import { describe, expect, it } from 'vitest';
import { resolveAppEnv } from './app-env';

describe('resolveAppEnv', () => {
    it('treats Vercel production as production', () => {
        expect(resolveAppEnv({ VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main' })).toBe('production');
    });
    it('treats the staging branch preview as staging', () => {
        expect(resolveAppEnv({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'staging' })).toBe('staging');
    });
    it('treats any other preview as preview', () => {
        expect(resolveAppEnv({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feature/x' })).toBe('preview');
    });
    it('defaults to development', () => {
        expect(resolveAppEnv({})).toBe('development');
        expect(resolveAppEnv({ VERCEL_ENV: 'development' })).toBe('development');
    });
    it('lets APP_ENV override, for hosts other than Vercel', () => {
        expect(resolveAppEnv({ APP_ENV: 'staging', VERCEL_ENV: 'production' })).toBe('staging');
        expect(resolveAppEnv({ NEXT_PUBLIC_APP_ENV: 'Production' })).toBe('production');
    });
    it('ignores an unknown APP_ENV', () => {
        expect(resolveAppEnv({ APP_ENV: 'qa', VERCEL_ENV: 'preview' })).toBe('preview');
    });
});
