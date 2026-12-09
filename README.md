This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Environment variables

| Name | Needed for |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in (scope: `drive.file`) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Session encryption and callback URL |
| `RESEND_API_KEY`, `FROM_EMAIL` | Email reminders and receipts (Resend; the sending domain must be verified there) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Reminder opt-ins: email + Hijri Zakat date only. Set automatically by Vercel's Upstash Redis integration (`UPSTASH_REDIS_REST_URL` / `_TOKEN` also work). In development without them, an in-memory store is used. |
| `CRON_SECRET` | Lets Vercel Cron call `/api/cron/reminders` (daily, 06:00 UTC, see `vercel.json`). Any long random string. |
| `REMINDERS_SECRET` | Optional. Signs unsubscribe links; falls back to `NEXTAUTH_SECRET`. Set it so rotating the session secret doesn't break old links. |
| `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` | "Open a sheet shared with me". An API key from the same Google Cloud project, restricted to the **Google Picker API** and to this site's domains. |
| `NEXT_PUBLIC_GOOGLE_APP_ID` | Same feature: the Google Cloud **project number** (not the project ID). |

Reminders: the daily job emails opted-in users 30 days before, 7 days before and on their Zakat date, and records each send so it never repeats. Every email has a one-click unsubscribe link.

Without the two picker settings, the "Open a sheet shared with me" option is hidden; everything else works. Enable the Google Picker API in the project before adding the key.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
