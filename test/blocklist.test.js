import assert from 'node:assert/strict';
import test from 'node:test';
import { entryPattern, makeBlockRule, normalizeEntry } from '../extension/blocklist.js';

test('normalizes domains, HTTP(S) URLs, paths and explicit ports', () => {
  assert.deepEqual(normalizeEntry(' HTTPS://Example.Org./ '), {
    value: 'example.org', hostname: 'example.org', port: '', path: '',
  });
  assert.deepEqual(normalizeEntry('https://Bücher.example:443/Some%20Path'), {
    value: 'xn--bcher-kva.example:443/Some%20Path',
    hostname: 'xn--bcher-kva.example',
    port: '443',
    path: '/Some%20Path',
  });
  assert.equal(normalizeEntry('example.org?tag=a+b').value, 'example.org/?tag=a+b');
  const defaultHttps = new RegExp(entryPattern(normalizeEntry('example.org:443')));
  assert.match('https://example.org/', defaultHttps);
  assert.doesNotMatch('http://example.org/', defaultHttps);
});

test('rejects blank entries, wildcards, fragments, user info and unsupported schemes', () => {
  for (const input of ['', '*.example.org', 'example.org/#here', 'https://me@example.org', 'ftp://example.org', 'http:/example.org', '/news']) {
    assert.throws(() => normalizeEntry(input), /Enter a domain/, input);
  }
});

test('domain patterns cover subdomains without matching lookalike hosts', () => {
  const matches = new RegExp(entryPattern(normalizeEntry('example.org')));
  for (const url of ['http://example.org/', 'https://www.example.org.:456/a?x=1']) {
    assert.match(url, matches);
  }
  for (const url of ['https://notexample.org/', 'https://example.org.other/', 'https://example.org@other.org/']) {
    assert.doesNotMatch(url, matches);
  }
});

test('path rules match a case-sensitive literal prefix on the named host and port', () => {
  const page = 'chrome-extension://extension/blocked.html';
  const rule = makeBlockRule(normalizeEntry('example.org:9000/Shorts/?tag=a+b'), 4, page);
  assert.equal(rule.id, 4);
  assert.deepEqual(rule.action, { type: 'redirect', redirect: { regexSubstitution: page + '#\\0' } });
  assert.deepEqual(rule.condition.resourceTypes, ['main_frame']);
  assert.equal(rule.condition.isUrlFilterCaseSensitive, true);

  const matches = new RegExp(rule.condition.regexFilter);
  assert.match('https://example.org:9000/Shorts/?tag=a+b&sort=asc', matches);
  assert.doesNotMatch('https://sub.example.org:9000/Shorts/?tag=a+b', matches);
  assert.doesNotMatch('https://example.org:9000/shorts/?tag=a+b', matches);
  assert.doesNotMatch('https://example.org:9000/Shorts/?tag=aab', matches);
  assert.doesNotMatch('https://example.org/Shorts/?tag=a+b', matches);
});
