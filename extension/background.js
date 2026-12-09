import { getStreak, isXUrl } from './streak.js';

const DAY_ALARM = 'streak-day';
const xNavigations = {
  url: [
    { schemes: ['http', 'https'], hostEquals: 'x.com' },
    { schemes: ['http', 'https'], hostSuffix: '.x.com' },
    { schemes: ['http', 'https'], hostEquals: 'x.com.' },
    { schemes: ['http', 'https'], hostSuffix: '.x.com.' },
  ],
};
let pending = Promise.resolve();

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

chrome.runtime.onInstalled.addListener(() => refresh());
chrome.runtime.onStartup.addListener(() => refresh());
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name === DAY_ALARM) refresh();
});
chrome.webNavigation.onBeforeNavigate.addListener(recordVisit, xNavigations);
chrome.webNavigation.onCommitted.addListener(recordVisit, xNavigations);
chrome.webNavigation.onHistoryStateUpdated.addListener(recordVisit, xNavigations);
chrome.webNavigation.onReferenceFragmentUpdated.addListener(recordVisit, xNavigations);
