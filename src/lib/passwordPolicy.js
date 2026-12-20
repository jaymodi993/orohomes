// Pure JS, browser-safe password strength & email policy (zero Node built-ins).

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

export function isValidEmail(email) {
  const s = String(email || '').trim().toLowerCase();
  if (!s || s.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}
