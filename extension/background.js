import { getStreak, isXUrl } from './streak.js';
import { entryPattern, makeBlockRule, normalizeEntry } from './blocklist.js';

const DAY_ALARM = 'streak-day';
const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');
const xNavigations = {
  url: [
    { schemes: ['http', 'https'], hostEquals: 'x.com' },
    { schemes: ['http', 'https'], hostSuffix: '.x.com' },
    { schemes: ['http', 'https'], hostEquals: 'x.com.' },
    { schemes: ['http', 'https'], hostSuffix: '.x.com.' },
  ],
};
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
}

function recordVisit({ frameId, url, documentLifecycle }) {
  if (frameId === 0 && documentLifecycle !== 'prerender' && isXUrl(url)) {
    refresh(Date.now());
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
  const rulesFor = (items) => items.map((item, index) => makeBlockRule(item, index + 1, BLOCKED_PAGE));
  const idsFor = (items) => items.map((_, index) => index + 1);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: idsFor(blockedUrls),
    addRules: rulesFor(next),
  });
  try {
    await chrome.storage.local.set({ blockedUrls: next });
  } catch (error) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: idsFor(next),
      addRules: rulesFor(blockedUrls),
    });
    throw error;
  }
}

async function checkSameDocumentNavigation(details) {
  const { frameId, url, tabId, documentLifecycle } = details;
  if (frameId !== 0 || documentLifecycle === 'prerender') return;
  const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
  if (blockedUrls.some((entry) => new RegExp(entryPattern(entry)).test(url))) {
    if ((await chrome.tabs.get(tabId)).url === url) {
      await chrome.tabs.update(tabId, { url: `${BLOCKED_PAGE}#${url}` });
    }
  } else {
    recordVisit(details);
  }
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

chrome.runtime.onInstalled.addListener(() => refresh());
chrome.runtime.onStartup.addListener(() => refresh());
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name === DAY_ALARM) refresh();
});
chrome.webNavigation.onCommitted.addListener(recordVisit, xNavigations);
const webNavigations = { url: [{ schemes: ['http', 'https'] }] };
const handleSameDocumentNavigation = (details) => checkSameDocumentNavigation(details).catch(console.error);
chrome.webNavigation.onHistoryStateUpdated.addListener(handleSameDocumentNavigation, webNavigations);
chrome.webNavigation.onReferenceFragmentUpdated.addListener(handleSameDocumentNavigation, webNavigations);
