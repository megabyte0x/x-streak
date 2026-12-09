import assert from 'node:assert/strict';
import test from 'node:test';
import { submitExtension } from '../scripts/publish.mjs';

const config = {
  CWS_PUBLISHER_ID: 'publisher',
  CWS_EXTENSION_ID: 'extension',
  CWS_CLIENT_ID: 'client',
  CWS_CLIENT_SECRET: 'test-client-secret',
  CWS_REFRESH_TOKEN: 'test-refresh-token',
};
const item = 'https://chromewebstore.googleapis.com/v2/publishers/publisher/items/extension';
const upload = item.replace('/v2/', '/upload/v2/') + ':upload';

function fixture(responses) {
  const calls = [];
  const wait = [];
  const zip = Buffer.from('test zip');
  return {
    calls,
    wait,
    zip,
    options: {
      env: config,
      read: async (path) => path.pathname.endsWith('manifest.json') ? '{"version":"1.2.0"}' : zip,
      request: async (url, options) => {
        calls.push({ url, ...options });
        assert.ok(responses.length, `Unexpected request to ${url}`);
        return Response.json(responses.shift());
      },
      wait: async (ms) => { wait.push(ms); },
    },
  };
}

test('skips store submission without credentials without touching the network', async () => {
  const { options, calls } = fixture([]);
  assert.match(await submitExtension({ ...options, env: {} }), /^Skipping Chrome Web Store submission/);
  assert.deepEqual(calls, []);
});

test('skips an already published or pending version, comparing version components numerically', async () => {
  for (const revision of ['publishedItemRevisionStatus', 'submittedItemRevisionStatus']) {
    const { options, calls } = fixture([
      { access_token: 'temporary' },
      { [revision]: { state: 'PENDING_REVIEW', distributionChannels: [{ crxVersion: '1.10' }] } },
    ]);
    assert.match(await submitExtension(options), /^Skipping version 1\.2\.0/);
    assert.deepEqual(calls.map(({ url }) => url), ['https://oauth2.googleapis.com/token', item + ':fetchStatus']);
  }
});

test('uploads the ZIP, waits for asynchronous validation, then submits for review', async () => {
  const { options, calls, wait, zip } = fixture([
    { access_token: 'temporary' },
    {},
    { uploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'SUCCEEDED' },
    { state: 'PENDING_REVIEW' },
  ]);
  assert.equal(await submitExtension(options), 'Chrome Web Store accepted version 1.2.0 (PENDING_REVIEW).');
  assert.deepEqual(calls.map(({ url }) => url), [
    'https://oauth2.googleapis.com/token', item + ':fetchStatus', upload,
    item + ':fetchStatus', item + ':fetchStatus', item + ':publish',
  ]);
  assert.deepEqual(wait, [5000, 5000]);
  assert.equal(calls[0].body.get('grant_type'), 'refresh_token');
  assert.equal(calls[2].method, 'POST');
  assert.equal(calls[2].body, zip);
  assert.equal(calls[2].headers.Authorization, 'Bearer temporary');
  assert.equal(calls.at(-1).method, 'POST');
  assert.equal(calls.at(-1).body, '{}');
});

test('does not submit a ZIP that the store rejects', async () => {
  const { options, calls } = fixture([{ access_token: 'temporary' }, {}, { uploadState: 'FAILED' }]);
  await assert.rejects(submitExtension(options), /upload did not succeed/);
  assert.equal(calls.at(-1).url, upload);
});
