import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency: string = 'USD',
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

// ─── WhatsApp ordering utilities ────────────────────────────────

/**
 * Determine whether the branch is currently open based on its configured
 * business hours. Uses Intl.DateTimeFormat to convert the current time into
 * the branch's IANA timezone — no external dependencies.
 *
 * Returns true (open) when:
 *  - business_hours_enabled is false
 *  - the current day has no configured entry
 *  - the current time falls within [open, close)
 */
export function isCurrentlyOpen(
  businessHours: Record<string, { open: string; close: string }>,
  timezone: string,
): boolean {
  const now = new Date();

  // Extract the short weekday name (e.g. "Mon") in the branch timezone
  const dayName = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
  }).format(now).toLowerCase().slice(0, 3); // "Mon" → "mon"

  const entry = businessHours[dayName];
  if (!entry) return true; // no config for this day → treat as open

  // Extract HH:MM in branch timezone
  const timeStr = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now).replace(/^24/, '00'); // midnight edge: "24:00" → "00:00"

  return timeStr >= entry.open && timeStr < entry.close;
}

/**
 * Format a price number as a locale-aware currency string.
 * Used in WhatsApp message body — consistent with cart display.
 */
function fmtPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

interface BuildWAMessageParams {
  greeting: string;
  items: Array<{ name: string; quantity: number; price: number; tax_percent: number }>;
  currency: string;
  orderType: 'dine_in' | 'takeaway' | 'delivery';
  tableOrName: string;
  note: string;
  /** Human-readable label for the order type (already resolved to diner's language). */
  orderTypeLabel: string;
}

/**
 * Build the pre-filled WhatsApp message text. Pure function — no side effects.
 * Caller should encodeURIComponent the result before appending to the wa.me URL.
 * Empty optional fields are omitted entirely (no orphaned "Note: " lines).
 */
// String.fromCharCode with surrogate pairs — the only form that survives
// all bundlers, minifiers and file encodings without corruption.
// Literal emoji in source files can be garbled on Windows; \u{} escapes
// can be mangled by older Terser/SWC targets. fromCharCode is always safe.
const E = {
  smile: String.fromCharCode(0xD83D, 0xDE0A), // 😊 U+1F60A
  cart:  String.fromCharCode(0xD83D, 0xDED2), // 🛒 U+1F6D2
  money: String.fromCharCode(0xD83D, 0xDCB0), // 💰 U+1F4B0
  box:   String.fromCharCode(0xD83D, 0xDCE6), // 📦 U+1F4E6
  memo:  String.fromCharCode(0xD83D, 0xDCDD), // 📝 U+1F4DD
};

export function buildWhatsAppMessage({
  greeting,
  items,
  currency,
  orderType,
  tableOrName,
  note,
  orderTypeLabel,
}: BuildWAMessageParams): string {
  const header = greeting.trim() || `Hi! I'd like to place an order ${E.smile}`;

  const itemLines = items
    .map((i) => {
      const lineTotal = i.price * i.quantity;
      const taxLine = i.tax_percent > 0
        ? ` (+${fmtPrice(i.price * (i.tax_percent / 100) * i.quantity, currency)} tax)`
        : '';
      return `• ${i.name} x${i.quantity} - ${fmtPrice(lineTotal, currency)}${taxLine}`;
    })
    .join('\n');

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tax      = items.reduce((sum, i) => sum + i.price * (i.tax_percent / 100) * i.quantity, 0);
  const total    = subtotal + tax;

  const lines: string[] = [
    header,
    '',
    `${E.cart} *My Order*`,
    '',
    itemLines,
    '',
  ];

  if (tax > 0) {
    lines.push(`Subtotal: ${fmtPrice(subtotal, currency)}`);
    lines.push(`Tax: ${fmtPrice(tax, currency)}`);
  }

  lines.push(`${E.money} *Total: ${fmtPrice(total, currency)}*`);
  lines.push('');
  lines.push(`${E.box} Order type: ${orderTypeLabel}`);

  // Conditional lines — omit entirely when empty
  if (orderType === 'dine_in' && tableOrName.trim()) {
    lines.push(`> Table / Name: ${tableOrName.trim()}`);
  }
  if (note.trim()) {
    lines.push(`${E.memo} Note: ${note.trim()}`);
  }

  lines.push('', '---', '_Sent via Qorobi_');

  return lines.join('\n');
}

export function generateVisitorId(): string {
  const existing = localStorage.getItem('qorobi_visitor_id');
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem('qorobi_visitor_id', id);
  return id;
}

export function getSessionId(): string {
  const existing = sessionStorage.getItem('qorobi_session_id');
  if (existing) return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem('qorobi_session_id', id);
  return id;
}
