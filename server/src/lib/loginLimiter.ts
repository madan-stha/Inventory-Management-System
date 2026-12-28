const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

// In memory: enough while the API runs as a single instance.
const failures = new Map<string, { count: number; until: number }>();

/** Minutes until this email may try again, or 0 if it may try now. */
export function minutesLocked(email: string, now = Date.now()): number {
  const entry = failures.get(email);
  if (!entry || entry.until <= now || entry.count < MAX_FAILURES) return 0;
  return Math.ceil((entry.until - now) / 60_000);
}

/** Count an attempt. Called before the password is checked, so that many
 * attempts at the same moment can't get past the limit. */
export function countAttempt(email: string, now = Date.now()) {
  for (const [key, entry] of failures) {
    if (entry.until <= now) failures.delete(key);
  }
  const entry = failures.get(email);
  if (entry) entry.count += 1;
  else failures.set(email, { count: 1, until: now + WINDOW_MS });
}

export const clearAttempts = (email: string) => failures.delete(email);
