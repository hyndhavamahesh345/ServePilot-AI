import { format, formatDistanceToNow, parseISO } from 'date-fns';

/**
 * Formats a numeric amount into currency string (defaults to INR).
 * @param {number|string|null|undefined} amount
 * @param {string} [currency='INR']
 * @returns {string}
 */
export function formatCurrency(amount, currency = 'INR') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  const numeric = Number(amount);
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}

/**
 * Formats an ISO date or Date object cleanly.
 * @param {string|Date|null|undefined} value
 * @param {string} [pattern='dd MMM yyyy']
 * @returns {string}
 */
export function formatDate(value, pattern = 'dd MMM yyyy') {
  if (!value) return '—';
  try {
    const date = typeof value === 'string' ? parseISO(value) : value;
    return format(date, pattern);
  } catch {
    return String(value);
  }
}

/**
 * Formats a timestamp as relative time (e.g. "5 minutes ago").
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function formatRelativeTime(value) {
  if (!value) return '—';
  try {
    const date = typeof value === 'string' ? parseISO(value) : value;
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return String(value);
  }
}

/**
 * Formats a number with locale-appropriate grouping.
 * @param {number|string|null|undefined} value
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toLocaleString('en-IN', {
    maximumFractionDigits: decimals,
  });
}
