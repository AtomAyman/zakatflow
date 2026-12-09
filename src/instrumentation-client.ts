import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from '@/lib/infra/sentry-options';

/** Browser error reporting. No session replay: screens show people's finances. */
Sentry.init(sentryOptions(process.env.NEXT_PUBLIC_SENTRY_DSN));

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
