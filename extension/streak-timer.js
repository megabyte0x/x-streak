import { formatStreakTimer } from './streak.js';

export async function startStreakTimer(timer) {
  let startedAt;
  const render = () => {
    if (startedAt !== undefined) timer.textContent = formatStreakTimer(startedAt, Date.now());
  };

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.startedAt) {
      startedAt = changes.startedAt.newValue ?? Date.now();
      render();
    }
  });

  const stored = await chrome.storage.local.get('startedAt');
  startedAt ??= stored.startedAt ?? Date.now();
  render();
  setInterval(render, 1000);
}
