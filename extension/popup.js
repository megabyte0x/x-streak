import { getStreak } from './streak.js';
import { startStreakTimer } from './streak-timer.js';

startStreakTimer(document.querySelector('#streak-timer')).catch(console.error);

const streak = document.querySelector('#streak');
const { startedAt = Date.now() } = await chrome.storage.local.get('startedAt');
const { days } = getStreak(startedAt, Date.now());
streak.textContent = `${days} ${days === 1 ? 'day' : 'days'}`;

const form = document.querySelector('#block-form');
const input = document.querySelector('#block-input');
const status = document.querySelector('#block-status');
const list = document.querySelector('#block-list');

function renderBlocklist(entries) {
  list.replaceChildren(...entries.map(({ value }) => {
    const item = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = value;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${value} from the blocklist`);
    remove.addEventListener('click', async () => {
      if (await changeBlocklist('remove-block', value)) input.focus();
    });
    item.append(label, remove);
    return item;
  }));
}

async function changeBlocklist(type, value) {
  const buttons = [...document.querySelectorAll('button')];
  for (const button of buttons) button.disabled = true;
  try {
    const result = await chrome.runtime.sendMessage({ type, value });
    if (!result.ok) throw new Error(result.error);
    const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
    renderBlocklist(blockedUrls);
    status.textContent = type === 'add-block' ? 'URL added.' : 'URL removed.';
    return true;
  } catch (error) {
    status.textContent = error.message;
    return false;
  } finally {
    for (const button of buttons) button.disabled = false;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (form.querySelector('button').disabled) return;
  if (await changeBlocklist('add-block', input.value)) {
    form.reset();
    input.focus();
  }
});

const { blockedUrls = [] } = await chrome.storage.local.get('blockedUrls');
renderBlocklist(blockedUrls);
