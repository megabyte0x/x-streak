import assert from 'node:assert/strict';
import test from 'node:test';
import { getStreak, isXUrl } from '../extension/streak.js';

test('counts X URLs with paths, fragments, subdomains, or a DNS root dot', () => {
  for (const url of [
    'https://x.com',
    'https://X.COM/home?tab=latest#top',
    'http://mobile.x.com:8080/alice/status/42',
    'https://foo.bar.x.com/',
    'https://x.com./',
  ]) {
    assert.equal(isXUrl(url), true, url);
  }
});

test('ignores other sites, lookalikes, non-web URLs, and invalid URLs', () => {
  for (const url of [
    'https://twitter.com',
    'https://notx.com/',
    'https://x.com.example.org/',
    'https://example.org/x.com',
    'https://x.com@example.org/',
    'ftp://x.com/',
    'blob:https://x.com/abc',
    'x.com',
  ]) {
    assert.equal(isXUrl(url), false, url);
  }
});

test('counts only complete 24-hour days and computes the next refresh', () => {
  const start = Date.parse('2025-11-01T23:45:00-04:00');
  const day = 86_400_000;
  assert.deepEqual(getStreak(start, start), { days: 0, nextDayAt: start + day });
  assert.deepEqual(getStreak(start, start + day - 1), { days: 0, nextDayAt: start + day });
  assert.deepEqual(getStreak(start, start + day), { days: 1, nextDayAt: start + 2 * day });
  assert.deepEqual(getStreak(start, start + 10 * day + 1), { days: 10, nextDayAt: start + 11 * day });
});

test('does not show negative streaks if the clock is set back', () => {
  assert.deepEqual(getStreak(1, 0), { days: 0, nextDayAt: 86_400_001 });
});
