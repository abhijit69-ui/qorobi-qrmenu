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
