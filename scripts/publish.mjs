import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const STORE_API = 'https://chromewebstore.googleapis.com';
const CONFIG = ['CWS_PUBLISHER_ID', 'CWS_EXTENSION_ID', 'CWS_CLIENT_ID', 'CWS_CLIENT_SECRET', 'CWS_REFRESH_TOKEN'];

function compareVersions(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

export async function submitExtension({ env = process.env, request = fetch, read = readFile, wait = delay } = {}) {
  const missing = CONFIG.filter((name) => !env[name]);
  if (missing.length) {
    return `Skipping Chrome Web Store submission; not configured: ${missing.join(', ')}.`;
  }

  async function json(operation, url, options) {
    const response = await request(url, { ...options, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`${operation} failed (HTTP ${response.status}).`);
    return response.json();
  }

  const { version } = JSON.parse(await read(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
  const { access_token: token } = await json('OAuth token exchange', 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.CWS_CLIENT_ID,
      client_secret: env.CWS_CLIENT_SECRET,
      refresh_token: env.CWS_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!token) throw new Error('OAuth token exchange did not return an access token.');

  const item = `publishers/${encodeURIComponent(env.CWS_PUBLISHER_ID)}/items/${encodeURIComponent(env.CWS_EXTENSION_ID)}`;
  const url = `${STORE_API}/v2/${item}`;
  const headers = { Authorization: `Bearer ${token}` };
  const status = () => json('Fetch item status', `${url}:fetchStatus`, { headers });
  const { publishedItemRevisionStatus, submittedItemRevisionStatus } = await status();
  const revisions = [
    publishedItemRevisionStatus,
    ...(['PENDING_REVIEW', 'STAGED'].includes(submittedItemRevisionStatus?.state) ? [submittedItemRevisionStatus] : []),
  ];
  const versions = revisions.flatMap((revision) => revision?.distributionChannels ?? [])
    .map(({ crxVersion }) => crxVersion).filter(Boolean);
  if (versions.some((remoteVersion) => compareVersions(remoteVersion, version) >= 0)) {
    return `Skipping version ${version}; this version or a newer one is already published or submitted.`;
  }

  const zip = await read(new URL('../dist/x-streak.zip', import.meta.url));
  let { uploadState } = await json('Upload extension ZIP', `${STORE_API}/upload/v2/${item}:upload`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/zip' },
    body: zip,
  });
  for (let attempt = 0; uploadState === 'IN_PROGRESS' && attempt < 60; attempt += 1) {
    await wait(5000);
    ({ lastAsyncUploadState: uploadState } = await status());
  }
  if (uploadState !== 'SUCCEEDED') {
    throw new Error('Chrome Web Store upload did not succeed. Check the item in the developer dashboard.');
  }

  const { state } = await json('Submit uploaded extension for review', `${url}:publish`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!['PENDING_REVIEW', 'PUBLISHED'].includes(state)) {
    throw new Error('Chrome Web Store did not confirm submission. Check the item in the developer dashboard.');
  }
  return `Chrome Web Store accepted version ${version} (${state}).`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await submitExtension());
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
