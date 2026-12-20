import { PAYMENT_CONFIG } from './constants.js';

export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, num));
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Sanitizes external URLs — blocks javascript:, vbscript:, and data: protocols (XSS protection).
 */
export function safeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:')
  ) {
    return '';
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

export function isValidImageUrl(url) {
  if (!url) return false;
  const trimmed = String(url).trim();
  return /^https?:\/\//i.test(trimmed) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed);
}

export function formatDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getGenderLabel(gender) {
  if (gender === 'boys') return 'Boys PG';
  if (gender === 'girls') return 'Girls PG';
  if (gender === 'co-ed') return 'Co-ed PG';
  return 'PG Stay';
}

export function getGenderBadgeClass(gender) {
  if (gender === 'boys') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (gender === 'girls') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-teal-50 text-teal-700 border-teal-200';
}

export function getStartingRent(pg) {
  const rooms = Array.isArray(pg?.room_types) ? pg.room_types : [];
  if (rooms.length === 0) return Number(pg?.starting_rent) || 0;
  const valid = rooms.map((r) => Number(r.monthly_rent)).filter((n) => Number.isFinite(n) && n >= 0);
  if (valid.length === 0) return 0;
  return Math.min(...valid);
}

export function getAverageRating(reviews) {
  const visible = (Array.isArray(reviews) ? reviews : []).filter(
    (r) => r.is_visible !== false
  );
  if (visible.length === 0) return { avg: 0, count: 0 };
  const sum = visible.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
  return { avg: Math.round((sum / visible.length) * 10) / 10, count: visible.length };
}

export function buildUpiUri({ amount = 750, note = 'OroHomes Listing Fee' } = {}) {
  const safeAmt = Math.max(0, Number(amount) || 750);
  const params = new URLSearchParams({
    pa: PAYMENT_CONFIG.upiId,
    pn: PAYMENT_CONFIG.upiName,
    am: String(safeAmt),
    cu: 'INR',
    tn: String(note || 'OroHomes Listing Fee').slice(0, 60),
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppFeeUrl({ pgName, amount, utr }) {
  const lines = [
    `Hi OroHomes Team,`,
    `I have submitted my PG listing: *${pgName || 'New PG'}*`,
    `Listing Fee: ₹${Math.max(0, Number(amount) || 750)}`,
    utr ? `UTR / Ref ID: ${utr}` : `Attaching my payment screenshot here.`,
  ];
  const text = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${PAYMENT_CONFIG.whatsappNumber}?text=${text}`;
}

export function buildWhatsAppInquiryUrl({ phone, pgName }) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hi! I found *${pgName}* on OroHomes and would like to know about room availability and schedule a visit.`
  );
  return `https://wa.me/${full}?text=${text}`;
}
