import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from '@/lib/infra/sentry-options';

/** Server and edge error reporting. Does nothing until NEXT_PUBLIC_SENTRY_DSN is set. */
export function register() {
    Sentry.init(sentryOptions(process.env.NEXT_PUBLIC_SENTRY_DSN));
}

export const onRequestError = Sentry.captureRequestError;
