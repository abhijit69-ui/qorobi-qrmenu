export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'th', label: 'Thai', flag: '🇹🇭' },
  { code: 'id', label: 'Indonesian', flag: '🇮🇩' },
  { code: 'ms', label: 'Malay', flag: '🇲🇾' },
  { code: 'ar', label: 'Arabic', flag: '🇸🇦', rtl: true },
  { code: 'vi', label: 'Vietnamese', flag: '🇻🇳' },
] as const;

export const SUBSCRIPTION_PLANS = {
  starter: { name: 'Starter', price: 9, branches: 1, languages: 3 },
  growth: { name: 'Growth', price: 19, branches: 3, languages: 6 },
  pro: { name: 'Pro', price: 39, branches: 10, languages: 6 },
} as const;

export const ORDER_STATUS_LABELS = {
  pending_verification: 'Awaiting Payment',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
  canceled: 'Canceled',
} as const;

export const ORDER_STATUS_COLORS = {
  pending_verification: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-blue-100 text-blue-800',
  preparing: 'bg-purple-100 text-purple-800',
  ready: 'bg-green-100 text-green-800',
  served: 'bg-gray-100 text-gray-800',
  canceled: 'bg-red-100 text-red-800',
} as const;
