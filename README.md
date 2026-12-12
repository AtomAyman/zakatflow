# Zakatfolio

Zakat, made clear. A Zakat calculator and tracker that keeps your numbers in your own Google Sheet.

- **For agents and contributors:** read [CLAUDE.md](CLAUDE.md) first (commands, layout, hard rules).
- **Why things are the way they are:** [docs/README.md](docs/README.md) indexes the history, decisions, lessons learnt, fiqh-sourcing rules and open decisions.
- **Related repos:** `zakatfolio-backend` (dataset and engine, private), `zakatfolio-data` (published dataset), `wasiyyah` (will planner, V2).

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run lint
npm run build
```

## Environment variables

| Name | Needed for |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in (scope: `drive.file`) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Session encryption and callback URL |
| `RESEND_API_KEY` | Email reminders and receipts |
| `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` | "Open a sheet shared with me". An API key from the same Google Cloud project, restricted to the **Google Picker API** and to this site's domains. |
| `NEXT_PUBLIC_GOOGLE_APP_ID` | Same feature: the Google Cloud **project number** (not the project ID). |

Without the two picker settings, the "Open a sheet shared with me" option is hidden; everything else works. Enable the Google Picker API in the project before adding the key.
