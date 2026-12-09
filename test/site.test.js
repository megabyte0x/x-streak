import test from 'node:test';
import assert from 'node:assert/strict';
import { createSiteWorker } from '../site/worker.js';
import { splitDuration, EXAMPLE_SECONDS } from '../site/demo.js';

const worker = createSiteWorker({
  '/': { type: 'text/html; charset=utf-8', body: '<h1>X Streak</h1>' },
  '/downloads/x-streak.zip': { type: 'application/zip', base64: true, body: 'UEsDBAD/' },
});

test('streak preview uses full 24-hour days and rolls over without drift', () => {
  assert.deepEqual(splitDuration(EXAMPLE_SECONDS), { days: 12, hours: 8, minutes: 24, seconds: 51 });
  assert.deepEqual(splitDuration(86399.9), { days: 0, hours: 23, minutes: 59, seconds: 59 });
  assert.deepEqual(splitDuration(86400), { days: 1, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(splitDuration(0), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(splitDuration(-1), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('landing page serves exact paths, query strings, and security headers', async () => {
  const response = worker.fetch(new Request('https://xstreak.megabyte.sh/?source=test'));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<h1>X Streak</h1>');
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(response.headers.get('cache-control'), /must-revalidate/);
});

test('ZIP downloads preserve binary bytes and download filename', async () => {
  const response = worker.fetch(new Request('https://xstreak.megabyte.sh/downloads/x-streak.zip'));
  assert.equal(response.headers.get('content-type'), 'application/zip');
  assert.match(response.headers.get('content-disposition'), /attachment; filename="x-streak.zip"/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), Uint8Array.from([80, 75, 3, 4, 0, 255]));
});

test('HEAD returns metadata without a body and unsupported methods cannot write', async () => {
  const head = worker.fetch(new Request('https://xstreak.megabyte.sh/', { method: 'HEAD' }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const post = worker.fetch(new Request('https://xstreak.megabyte.sh/', { method: 'POST' }));
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});

test('unknown paths return a real 404 rather than the landing page', async () => {
  const response = worker.fetch(new Request('https://xstreak.megabyte.sh/missing.js'));
  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type'), /text\/plain/);
  const head = worker.fetch(new Request('https://xstreak.megabyte.sh/missing.js', { method: 'HEAD' }));
  assert.equal(head.status, 404);
  assert.equal(await head.text(), '');
});
