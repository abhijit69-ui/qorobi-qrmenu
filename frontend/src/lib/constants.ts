export const SUPPORTED_LANGUAGES = [
  {
    code: 'en', label: 'English', flag: '🇬🇧',
    nativeLabel: 'English', nativeName: 'Name', nativeDescription: 'Description',
    namePlaceholder: 'e.g. Grilled Salmon', descPlaceholder: 'Describe this item…',
  },
  {
    code: 'th', label: 'Thai', flag: '🇹🇭',
    nativeLabel: 'ภาษาไทย', nativeName: 'ชื่อ', nativeDescription: 'คำอธิบาย',
    namePlaceholder: 'เช่น ปลาแซลมอนย่าง', descPlaceholder: 'อธิบายเมนูนี้…',
  },
  {
    code: 'id', label: 'Indonesian', flag: '🇮🇩',
    nativeLabel: 'Bahasa Indonesia', nativeName: 'Nama', nativeDescription: 'Deskripsi',
    namePlaceholder: 'mis. Salmon Panggang', descPlaceholder: 'Jelaskan menu ini…',
  },
  {
    code: 'ms', label: 'Malay', flag: '🇲🇾',
    nativeLabel: 'Bahasa Melayu', nativeName: 'Nama', nativeDescription: 'Penerangan',
    namePlaceholder: 'cth. Salmon Bakar', descPlaceholder: 'Huraikan item ini…',
  },
  {
    code: 'ar', label: 'Arabic', flag: '🇸🇦', rtl: true,
    nativeLabel: 'العربية', nativeName: 'الاسم', nativeDescription: 'الوصف',
    namePlaceholder: 'مثال: سلمون مشوي', descPlaceholder: 'صف هذا الطبق…',
  },
  {
    code: 'vi', label: 'Vietnamese', flag: '🇻🇳',
    nativeLabel: 'Tiếng Việt', nativeName: 'Tên', nativeDescription: 'Mô tả',
    namePlaceholder: 'vd. Cá hồi nướng', descPlaceholder: 'Mô tả món này…',
  },
] as const;

// ─── Currencies & Timezones ──────────────────────────────────────
// Curated for our SEA-first + UAE expansion target market. Used by both the
// onboarding flow (creating a branch) and the branches Settings tab (editing).

export const CURRENCIES = [
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'MYR', label: 'MYR — Malaysian Ringgit' },
  { value: 'THB', label: 'THB — Thai Baht' },
  { value: 'IDR', label: 'IDR — Indonesian Rupiah' },
  { value: 'PHP', label: 'PHP — Philippine Peso' },
  { value: 'VND', label: 'VND — Vietnamese Dong' },
  { value: 'AED', label: 'AED — UAE Dirham' },
] as const;

export const TIMEZONES = [
  { value: 'Asia/Singapore', label: 'Singapore (GMT+8)' },
  { value: 'Asia/Kuala_Lumpur', label: 'Kuala Lumpur (GMT+8)' },
  { value: 'Asia/Bangkok', label: 'Bangkok (GMT+7)' },
  { value: 'Asia/Jakarta', label: 'Jakarta (GMT+7)' },
  { value: 'Asia/Manila', label: 'Manila (GMT+8)' },
  { value: 'Asia/Ho_Chi_Minh', label: 'Ho Chi Minh City (GMT+7)' },
  { value: 'Asia/Dubai', label: 'Dubai (GMT+4)' },
  { value: 'Asia/Kolkata', label: 'India (GMT+5:30)' },
] as const;

export const SUBSCRIPTION_PLANS = {
  starter: { name: 'Starter', price: 9, annualPrice: 90, branches: 1, items: 75, languages: 3 },
  growth: { name: 'Growth', price: 19, annualPrice: 190, branches: 3, items: null, languages: 6 },
  pro: { name: 'Pro', price: 39, annualPrice: 390, branches: 10, items: null, languages: 6 },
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
