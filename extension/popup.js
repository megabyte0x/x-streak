import { getStreak } from './streak.js';

const streak = document.querySelector('#streak');
const { startedAt = Date.now() } = await chrome.storage.local.get('startedAt');
const { days } = getStreak(startedAt, Date.now());
streak.textContent = `${days} ${days === 1 ? 'day' : 'days'}`;
