const DAY_MS = 24 * 60 * 60 * 1000;

export function isXUrl(value) {
  try {
    const { protocol, hostname } = new URL(value);
    const host = hostname.replace(/\.$/, '');
    return (protocol === 'https:' || protocol === 'http:') &&
      (host === 'x.com' || host.endsWith('.x.com'));
  } catch {
    return false;
  }
}

export function getStreak(startedAt, now) {
  const days = Math.max(0, Math.floor((now - startedAt) / DAY_MS));
  return { days, nextDayAt: startedAt + (days + 1) * DAY_MS };
}

export function formatStreakTimer(startedAt, now) {
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return [
    Math.floor(seconds / (DAY_MS / 1000)),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map((part) => String(part).padStart(2, '0')).join(':');
}
