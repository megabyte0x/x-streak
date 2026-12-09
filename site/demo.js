export const EXAMPLE_SECONDS = 12 * 86400 + 8 * 3600 + 24 * 60 + 51;

export function splitDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}
