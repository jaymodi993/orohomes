import crypto from 'crypto';

// Common weak/breached passwords blocked client & server side
const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'admin123',
  'admin@123',
  'letmein123',
  'welcome123',
  'orohomes',
  'orohomes123',
  'india123',
]);

/**
 * Evaluates password strength against OWASP-aligned criteria.
 * Works safely in both browser and Node.js runtimes.
 */
export function evaluatePasswordStrength(password = '', email = '') {
  const pwd = String(password || '');
  const emailPrefix = String(email || '').split('@')[0].toLowerCase().trim();

  const checks = {
    minLength: pwd.length >= 8,
    strongLength: pwd.length >= 12,
    hasUpper: /[A-Z]/.test(pwd),
    hasLower: /[a-z]/.test(pwd),
    hasNumber: /[0-9]/.test(pwd),
    hasSpecial: /[^A-Za-z0-9]/.test(pwd),
    notCommon: pwd.length > 0 && !COMMON_WEAK_PASSWORDS.has(pwd.toLowerCase()),
    notEmail: !emailPrefix || emailPrefix.length < 3 || !pwd.toLowerCase().includes(emailPrefix),
  };

  let score = 0;
  if (checks.minLength) score += 1;
  if (checks.hasUpper && checks.hasLower) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecial) score += 1;
  if (checks.strongLength) score += 1;

  const isValid =
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasNumber &&
    checks.hasSpecial &&
    checks.notCommon &&
    checks.notEmail;

  const label =
    pwd.length === 0
      ? ''
      : !checks.notCommon
      ? 'Compromised / Common'
      : score <= 2
      ? 'Weak'
      : score === 3
      ? 'Fair'
      : score === 4
      ? 'Strong'
      : 'Very Strong';

  let error = '';
  if (!checks.minLength) error = 'Password must be at least 8 characters.';
  else if (!checks.hasUpper) error = 'Add at least one uppercase letter (A–Z).';
  else if (!checks.hasLower) error = 'Add at least one lowercase letter (a–z).';
  else if (!checks.hasNumber) error = 'Add at least one number (0–9).';
  else if (!checks.hasSpecial) error = 'Add at least one special character (!@#$%^&*).';
  else if (!checks.notCommon) error = 'This password is too common. Choose a unique password.';
  else if (!checks.notEmail) error = 'Password cannot contain your email username.';

  return { isValid, score, label, checks, error };
}

/**
 * Validates standard email format cleanly without ReDoS risk.
 */
export function isValidEmail(email) {
  const s = String(email || '').trim().toLowerCase();
  if (!s || s.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

/**
 * SHA-256 salted fingerprint for privacy-preserving rate-limit & audit keys.
 * Never stores plaintext emails, IPs, OTPs, or passwords.
 */
export function hashIdentifier(value) {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'orohomes-sec-salt';
  return crypto
    .createHash('sha256')
    .update(`${salt}:${String(value || '').toLowerCase().trim()}`)
    .digest('hex');
}

/**
 * Extracts best-effort client IP from reverse-proxy / Vercel headers.
 */
export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'local';
}

/**
 * In-memory sliding-window rate limiter & lockout tracker.
 * Use Upstash Redis / KV for multi-region distributed production at scale.
 */
const buckets = new Map();
const MAX_BUCKETS = 10000;

function pruneBuckets(now) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.expiresAt <= now && (!entry.lockedUntil || entry.lockedUntil <= now)) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(key, { maxRequests = 5, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  pruneBuckets(now);

  const entry = buckets.get(key);
  if (!entry || entry.expiresAt <= now) {
    buckets.set(key, { count: 1, expiresAt: now + windowMs, lockedUntil: 0 });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (entry.lockedUntil && entry.lockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }

  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((entry.expiresAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxRequests - entry.count, retryAfterSec: 0 };
}

export function recordFailedAttempt(key, { maxAttempts = 5, windowMs = 15 * 60 * 1000, lockoutMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  pruneBuckets(now);

  const entry = buckets.get(key);
  if (!entry || entry.expiresAt <= now) {
    buckets.set(key, { count: 1, expiresAt: now + windowMs, lockedUntil: 0 });
    return { locked: false, attemptsLeft: maxAttempts - 1, retryAfterSec: 0 };
  }

  entry.count += 1;
  if (entry.count >= maxAttempts) {
    entry.lockedUntil = now + lockoutMs;
    entry.expiresAt = Math.max(entry.expiresAt, entry.lockedUntil);
    return {
      locked: true,
      attemptsLeft: 0,
      retryAfterSec: Math.ceil(lockoutMs / 1000),
    };
  }

  return {
    locked: false,
    attemptsLeft: Math.max(0, maxAttempts - entry.count),
    retryAfterSec: 0,
  };
}

export function isLockedOut(key) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (entry?.lockedUntil && entry.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function clearAttempts(key) {
  buckets.delete(key);
}

/**
 * Only allows internal relative redirects (prevents open-redirect attacks).
 */
export function safeRedirectPath(path, fallback = '/search') {
  const p = String(path || '').trim();
  if (!p.startsWith('/') || p.startsWith('//') || p.includes('\\')) return fallback;
  return p;
}
