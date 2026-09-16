/**
 * Login throttle — tracks failed login attempts per account (IP + email).
 *
 * Unlike a middleware rate limiter (which blocks the request BEFORE the
 * password is checked), this lives INSIDE the login flow so the submitted
 * password is ALWAYS verified: a correct password always logs the user in and
 * clears any accumulated failures, while wrong passwords get a clear cooldown
 * message after a few attempts so repeated typos don't look like a dead server
 * and don't permanently lock an account.
 */

const failedAttempts = new Map();

const MAX_FAILS = parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 5;
const COOLDOWN_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000;
const MAX_KEYS = 1000;

const keyFor = (ip, email) => `${ip}:${String(email || '').trim().toLowerCase()}`;

export const loginThrottleMessage = () => {
  const minutes = Math.ceil(COOLDOWN_MS / 60000);
  return `Too many failed login attempts. Please wait ${minutes} minutes before trying again.`;
};

export const clearLoginThrottle = (ip, email) => {
  failedAttempts.delete(keyFor(ip, email));
};

const prune = () => {
  if (failedAttempts.size < MAX_KEYS) {
    return;
  }
  const now = Date.now();
  for (const [key, entry] of failedAttempts) {
    if (entry.blockedUntil && entry.blockedUntil <= now) {
      failedAttempts.delete(key);
    } else if (!entry.blockedUntil && now - entry.lastAt > COOLDOWN_MS) {
      failedAttempts.delete(key);
    }
  }
};

/**
 * Records a failed attempt for the account.
 * Returns true when the account is currently in a cooldown block (either this
 * attempt crossed the threshold, or it was already blocked) — the caller
 * should respond with a 429 instead of a plain 401. A correct password always
 * bypasses this via clearLoginThrottle().
 */
export const recordLoginFailure = (ip, email) => {
  const key = keyFor(ip, email);
  const now = Date.now();
  const entry = failedAttempts.get(key);

  prune();

  if (entry && entry.blockedUntil > now) {
    return true;
  }

  const count = entry ? entry.count + 1 : 1;
  if (count >= MAX_FAILS) {
    failedAttempts.set(key, { count: 0, blockedUntil: now + COOLDOWN_MS, lastAt: now });
    return true;
  }

  failedAttempts.set(key, { count, blockedUntil: 0, lastAt: now });
  return false;
};
