// Google's file picker, used to open a Zakatfolio sheet someone shared with
// the user. With the drive.file scope, the app can only reach a file the user
// created with it or picked here, so this is how a shared sheet is opened.
//
// Needs two public settings (Google Cloud console, same project as the
// sign-in client): NEXT_PUBLIC_GOOGLE_PICKER_API_KEY (an API key restricted to
// the Picker API and this site) and NEXT_PUBLIC_GOOGLE_APP_ID (the project
// number). Without them the "Open a shared sheet" option is hidden.

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
    interface Window {
        gapi?: any;
        google?: any;
    }
}

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
const APP_ID = process.env.NEXT_PUBLIC_GOOGLE_APP_ID;

export const pickerConfigured = Boolean(API_KEY && APP_ID);

let loading: Promise<void> | null = null;

function loadPickerScript(): Promise<void> {
    if (window.google?.picker) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://apis.google.com/js/api.js';
        script.async = true;
        script.onload = () => window.gapi.load('picker', { callback: resolve, onerror: reject });
        script.onerror = () => reject(new Error('Could not load Google’s file picker.'));
        document.head.appendChild(script);
    }).catch((e) => {
        loading = null;
        throw e;
    });
    return loading;
}

async function pickerToken(): Promise<string> {
    const res = await fetch('/api/storage/picker-token', { method: 'POST' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.data?.accessToken) throw new Error(json.error || 'Please sign in again.');
    return json.data.accessToken;
}

/** Opens the picker on spreadsheets shared with the user. Resolves with the file ID, or null if cancelled. */
export async function pickSharedSheet(): Promise<string | null> {
    if (!pickerConfigured) throw new Error('Opening shared sheets isn’t set up yet.');
    const [token] = await Promise.all([pickerToken(), loadPickerScript()]);
    const picker = window.google.picker;

    return new Promise((resolve) => {
        const view = new picker.DocsView(picker.ViewId.SPREADSHEETS)
            .setOwnedByMe(false)
            .setIncludeFolders(false)
            .setMode(picker.DocsViewMode.LIST);
        new picker.PickerBuilder()
            .addView(view)
            .setTitle('Open a Zakatfolio sheet shared with you')
            .setOAuthToken(token)
            .setDeveloperKey(API_KEY)
            .setAppId(APP_ID)
            .setCallback((data: any) => {
                if (data.action === picker.Action.PICKED) resolve(data.docs?.[0]?.id ?? null);
                else if (data.action === picker.Action.CANCEL) resolve(null);
            })
            .build()
            .setVisible(true);
    });
}
/* eslint-enable @typescript-eslint/no-explicit-any */
