import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeEntry } from '../extension/blocklist.js';

test('navigation fallback enforces the blocklist without restarting a blocked X streak', async (t) => {
  const extension = 'chrome-extension://x-streak/';
  const x = 'https://x.com/home';
  const allowed = 'https://example.org/';
  const startedAt = Date.now() - 3 * 86_400_000;
  const storage = { startedAt, blockedUrls: [normalizeEntry('x.com')] };
  const tabs = new Map();
  const redirects = [];
  const ruleUpdates = [];
  const listeners = new Map();
  const event = (name) => ({ addListener: (callback) => listeners.set(name, callback) });

  globalThis.chrome = {
    runtime: {
      getURL: (path) => extension + path,
      onInstalled: event('installed'),
      onStartup: event('startup'),
      onMessage: event('message'),
    },
    storage: {
      local: {
        get: async (key) => ({ [key]: storage[key] }),
        set: async (values) => Object.assign(storage, values),
      },
    },
    action: {
      setBadgeText() {},
      setBadgeBackgroundColor() {},
      setBadgeTextColor() {},
      setTitle() {},
    },
    alarms: { onAlarm: event('alarm'), create() {} },
    declarativeNetRequest: { updateDynamicRules: async (update) => ruleUpdates.push(update) },
    tabs: {
      get: async (id) => tabs.get(id),
      query: async () => [...tabs].map(([id, tab]) => ({ id, ...tab })),
      update: async (id, { url }) => redirects.push([id, url]),
      onUpdated: event('updated'),
    },
    webNavigation: {
      onBeforeNavigate: event('before'),
      onCommitted: event('commit'),
      onHistoryStateUpdated: event('history'),
      onReferenceFragmentUpdated: event('fragment'),
    },
  };
  t.after(() => { delete globalThis.chrome; });
  await import('../extension/background.js');

  const dispatch = (name, ...args) => listeners.get(name)(...args);
  const navigation = { tabId: 1, frameId: 0, url: x };
  const blocked = (url) => `${extension}blocked.html#${url}`;

  await t.test('blocks a committed X navigation without resetting the timestamp', async () => {
    tabs.set(1, { url: x });
    await dispatch('commit', navigation);
    assert.deepEqual(redirects.splice(0), [[1, blocked(x)]]);
    assert.equal(storage.startedAt, startedAt);
  });

  await t.test('uses pending URLs but never overwrites a newer navigation', async () => {
    tabs.set(1, { url: allowed, pendingUrl: x });
    await dispatch('before', navigation);
    await dispatch('updated', 1, { status: 'loading' }, tabs.get(1));
    assert.deepEqual(redirects.splice(0), [[1, blocked(x)], [1, blocked(x)]]);

    tabs.set(1, { url: x, pendingUrl: allowed });
    await dispatch('commit', navigation);
    await dispatch('updated', 1, { status: 'loading' }, { url: x });
    assert.deepEqual(redirects.splice(0), []);
    assert.equal(storage.startedAt, startedAt);
  });

  await t.test('adding a URL immediately redirects already-open matching tabs', async () => {
    tabs.set(1, { url: allowed });
    tabs.set(2, { url: 'https://another.org/' });
    const result = await new Promise((resolve) => {
      assert.equal(dispatch('message', { type: 'add-block', value: 'example.org' },
        { url: extension + 'popup.html' }, resolve), true);
    });
    assert.deepEqual(result, { ok: true });
    assert.equal(ruleUpdates.at(-1).addRules.length, 2);
    assert.deepEqual(redirects.splice(0), [[1, blocked(allowed)]]);
    assert.equal(storage.startedAt, startedAt);
  });

  await t.test('an allowed committed X navigation still resets the streak', async () => {
    storage.blockedUrls = [];
    tabs.set(1, { url: x });
    await dispatch('commit', navigation);
    assert.ok(storage.startedAt > startedAt);
    assert.deepEqual(redirects, []);
  });
});
