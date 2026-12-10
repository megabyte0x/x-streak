import { getStreak, isXUrl } from './streak.js';
import { entryPattern, makeBlockRule, normalizeEntry } from './blocklist.js';

const DAY_ALARM = 'streak-day';
const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');
const WEB_NAVIGATIONS = { url: [{ schemes: ['http', 'https'] }] };
const HTTP_URL = /^https?:\/\//;
const redirecting = new Set();
let pending = Promise.resolve();
let pendingBlocklist = Promise.resolve();

function refresh(visitedAt) {
  pending = pending.then(async () => {
    let { startedAt } = await chrome.storage.local.get('startedAt');
    const now = Date.now();
    if (visitedAt !== undefined || startedAt === undefined) {
      startedAt = visitedAt ?? now;
      await chrome.storage.local.set({ startedAt });
    }

    const { days, nextDayAt } = getStreak(startedAt, now);
    await Promise.all([
      chrome.action.setBadgeText({ text: String(days) }),
      chrome.action.setBadgeBackgroundColor({ color: '#0b7660' }),
      chrome.action.setBadgeTextColor({ color: '#ffffff' }),
      chrome.action.setTitle({ title: `X Streak: ${days} ${days === 1 ? 'day' : 'days'}` }),
      chrome.alarms.create(DAY_ALARM, { when: nextDayAt }),
    ]);
  }).catch(console.error);
  return pending;
}

function isBlocked(url, entries) {
  return entries.some((entry) => new RegExp(entryPattern(entry)).test(url));
}

async function redirectTab(tabId, url) {
  const key = `${tabId}:${url}`;
  if (redirecting.has(key)) return;
  redirecting.add(key);
  try {
    const tab = await chrome.tabs.get(tabId);
    if ((tab.pendingUrl ?? tab.url) === url) {
      await chrome.tabs.update(tabId, { url: `${BLOCKED_PAGE}#${url}` });
    }
  } finally {
    redirecting.delete(key);
  }
}

async function redirectOpenTabs(entries) {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(({ id, pendingUrl, url }) => {
    const current = pendingUrl ?? url;
    if (current && isBlocked(current, entries)) return redirectTab(id, current).catch(console.error);
  }));
}

async function handleNavigation({ tabId, url }, recordVisit) {
  if (!url || !HTTP_URL.test(url)) return;
  await pendingBlocklist;
  const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
  if (isBlocked(url, blockedUrls)) {
    await redirectTab(tabId, url);
  } else if (recordVisit && isXUrl(url)) {
    await refresh(Date.now());
  }
}

const onTopLevelNavigation = (recordVisit) => (details) => {
  if (details.frameId !== 0 || details.documentLifecycle === 'prerender') return;
  return handleNavigation(details, recordVisit).catch(console.error);
};

async function replaceBlockRules(previous, next) {
  const dnr = chrome.declarativeNetRequest;
  const removeRuleIds = previous.map((_, index) => index + 1);
  const addRules = next.map((entry, index) => makeBlockRule(entry, index + 1, BLOCKED_PAGE));
  try {
    await dnr.updateDynamicRules({ removeRuleIds, addRules });
  } catch (error) {
    const support = await Promise.all(addRules.map(({ condition }) => dnr.isRegexSupported({
      regex: condition.regexFilter,
      isCaseSensitive: condition.isUrlFilterCaseSensitive,
      requireCapturing: true,
    })));
    // Keep oversized entries in storage for the navigation fallback.
    const supportedRules = addRules.filter((_, index) => support[index].reason !== 'memoryLimitExceeded');
    if (supportedRules.length === addRules.length) throw error;
    await dnr.updateDynamicRules({ removeRuleIds, addRules: supportedRules });
  }
}

async function updateBlocklist({ type, value }) {
  const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
  const entry = normalizeEntry(value);
  const listed = blockedUrls.some((item) => item.value === entry.value);
  if (type === 'add-block' && listed) throw new Error('That URL is already blocked.');
  if (type === 'remove-block' && !listed) return;

  const next = type === 'add-block'
    ? [...blockedUrls, entry]
    : blockedUrls.filter((item) => item.value !== entry.value);
  await replaceBlockRules(blockedUrls, next);
  try {
    await chrome.storage.local.set({ blockedUrls: next });
  } catch (error) {
    await replaceBlockRules(next, blockedUrls);
    throw error;
  }
  if (type === 'add-block') await redirectOpenTabs([entry]).catch(console.error);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.url !== chrome.runtime.getURL('popup.html') ||
      !['add-block', 'remove-block'].includes(message?.type)) return;
  pendingBlocklist = pendingBlocklist.then(() => updateBlocklist(message)).then(
    () => sendResponse({ ok: true }),
    (error) => sendResponse({ ok: false, error: error.message }),
  );
  return true;
});

function initialize() {
  refresh();
  return chrome.storage.local.get('blockedUrls')
    .then(({ blockedUrls = [] }) => {
      if (blockedUrls.length) return redirectOpenTabs(blockedUrls);
    }).catch(console.error);
}

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'update') {
    pendingBlocklist = pendingBlocklist.then(async () => {
      const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
      if (blockedUrls.length) await replaceBlockRules(blockedUrls, blockedUrls);
    }).catch(console.error);
  }
  return pendingBlocklist.then(initialize);
});
chrome.runtime.onStartup.addListener(initialize);
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name === DAY_ALARM) refresh();
});
chrome.webNavigation.onBeforeNavigate.addListener(onTopLevelNavigation(false), WEB_NAVIGATIONS);
const onVisit = onTopLevelNavigation(true);
chrome.webNavigation.onCommitted.addListener(onVisit, WEB_NAVIGATIONS);
chrome.webNavigation.onHistoryStateUpdated.addListener(onVisit, WEB_NAVIGATIONS);
chrome.webNavigation.onReferenceFragmentUpdated.addListener(onVisit, WEB_NAVIGATIONS);
chrome.tabs.onUpdated.addListener((tabId, changes, tab) => {
  const url = changes.url ?? (changes.status === 'loading' ? tab.pendingUrl : undefined);
  return handleNavigation({ tabId, url }, false).catch(console.error);
});
