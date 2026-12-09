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
