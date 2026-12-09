// Runs before every build (npm "prebuild"). On production and staging builds
// it fails the deploy when a required secret is missing or still a
// placeholder, so a misconfigured build never replaces the live one.
// Local and preview builds only warn.

const vercelEnv = process.env.VERCEL_ENV;
const branch = process.env.VERCEL_GIT_COMMIT_REF;
const appEnv =
  process.env.APP_ENV ||
  (vercelEnv === 'production' ? 'production' : vercelEnv === 'preview' ? (branch === 'staging' ? 'staging' : 'preview') : 'development');

const REQUIRED = {
  NEXTAUTH_SECRET: (v) => v.length >= 32 || 'must be at least 32 characters (openssl rand -base64 32)',
  NEXTAUTH_URL: (v) => /^https?:\/\//.test(v) || 'must be a full URL',
  GOOGLE_CLIENT_ID: (v) => v.endsWith('.apps.googleusercontent.com') || 'is not a Google OAuth client id',
  GOOGLE_CLIENT_SECRET: () => true,
};
const PLACEHOLDER = /^(changeme|todo|xxx+|your[-_].*|placeholder)$/i;

const problems = [];
for (const [key, check] of Object.entries(REQUIRED)) {
  const value = process.env[key]?.trim();
  if (!value) { problems.push(`${key} is not set`); continue; }
  if (PLACEHOLDER.test(value)) { problems.push(`${key} is a placeholder`); continue; }
  const ok = check(value);
  if (ok !== true) problems.push(`${key} ${ok}`);
}
if (appEnv === 'production' && process.env.NEXTAUTH_URL && !process.env.NEXTAUTH_URL.startsWith('https://')) {
  problems.push('NEXTAUTH_URL must use https in production');
}
if (appEnv !== 'production' && !process.env.EMAIL_ALLOWLIST) {
  console.warn(`[check-env] ${appEnv}: EMAIL_ALLOWLIST is empty, so this build sends no email.`);
}

if (problems.length) {
  const strict = appEnv === 'production' || appEnv === 'staging';
  const msg = `[check-env] ${appEnv} build:\n  - ${problems.join('\n  - ')}`;
  if (strict) {
    console.error(`${msg}\nFix these in the host's environment variables for "${appEnv}". The live site is unchanged.`);
    process.exit(1);
  }
  console.warn(`${msg}\n(Only a warning outside production and staging.)`);
} else {
  console.log(`[check-env] ${appEnv} build: required settings present.`);
}
