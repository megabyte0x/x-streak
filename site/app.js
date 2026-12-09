import { EXAMPLE_SECONDS, splitDuration } from './demo.js';

const startedAt = performance.now();
let offset = EXAMPLE_SECONDS;
let resetAt = startedAt;
let reset = false;

function renderTimer() {
  const duration = splitDuration(offset + (performance.now() - resetAt) / 1000);
  for (const [unit, value] of Object.entries(duration)) {
    document.getElementById(`timer-${unit}`).textContent = String(value).padStart(2, '0');
  }
  document.getElementById('streak-days').textContent = duration.days;
  document.getElementById('badge-count').textContent = duration.days;
  document.querySelector('.toolbar-icon').setAttribute('aria-label', `Example toolbar badge: ${duration.days} days`);
}

renderTimer();
setInterval(renderTimer, 1000);

document.getElementById('reset-demo').addEventListener('click', (event) => {
  reset = !reset;
  offset = reset ? 0 : EXAMPLE_SECONDS;
  resetAt = performance.now();
  document.getElementById('demo-message').textContent = reset
    ? 'A fresh start. Every second counts.'
    : 'Look at you, doing literally anything else.';
  event.currentTarget.innerHTML = reset ? 'Restore preview <span aria-hidden="true">↻</span>' : 'Try a reset <span aria-hidden="true">↻</span>';
  renderTimer();
});

const browserButtons = document.querySelectorAll('[data-browser]');
for (const button of browserButtons) {
  button.addEventListener('click', () => {
    for (const tab of browserButtons) {
      const selected = tab === button;
      tab.classList.toggle('selected', selected);
      tab.setAttribute('aria-pressed', String(selected));
    }
    document.getElementById('extensions-url').textContent = `${button.dataset.browser}://extensions`;
    document.getElementById('copy-status').textContent = 'Desktop Chrome and Brave. No store account needed.';
  });
}

document.getElementById('copy-url').addEventListener('click', async () => {
  const address = document.getElementById('extensions-url').textContent;
  try {
    await navigator.clipboard.writeText(address);
    document.getElementById('copy-status').textContent = 'Copied! Paste it into your browser’s address bar.';
  } catch {
    document.getElementById('copy-status').textContent = `Select and copy ${address}, then paste it into your address bar.`;
  }
});

fetch('/version.json').then(response => {
  if (!response.ok) throw new Error('Version unavailable');
  return response.json();
}).then(({ version }) => {
  document.getElementById('extension-version').textContent = `v${version}`;
}).catch(() => { /* The download and installation guide work without version metadata. */ });
