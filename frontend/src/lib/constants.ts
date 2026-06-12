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
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'SGD', label: 'SGD - Singapore Dollar' },
  { value: 'MYR', label: 'MYR - Malaysian Ringgit' },
  { value: 'THB', label: 'THB - Thai Baht' },
  { value: 'IDR', label: 'IDR - Indonesian Rupiah' },
  { value: 'PHP', label: 'PHP - Philippine Peso' },
  { value: 'VND', label: 'VND - Vietnamese Dong' },
  { value: 'AED', label: 'AED - UAE Dirham' },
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

export const WA_COUNTRY_CODES = [
  { code: '62',  flag: '🇮🇩', label: 'Indonesia (+62)' },
  { code: '66',  flag: '🇹🇭', label: 'Thailand (+66)' },
  { code: '60',  flag: '🇲🇾', label: 'Malaysia (+60)' },
  { code: '84',  flag: '🇻🇳', label: 'Vietnam (+84)' },
  { code: '65',  flag: '🇸🇬', label: 'Singapore (+65)' },
  { code: '63',  flag: '🇵🇭', label: 'Philippines (+63)' },
  { code: '971', flag: '🇦🇪', label: 'UAE (+971)' },
  { code: '974', flag: '🇶🇦', label: 'Qatar (+974)' },
  { code: '966', flag: '🇸🇦', label: 'Saudi Arabia (+966)' },
  { code: '91',  flag: '🇮🇳', label: 'India (+91)' },
] as const;

export const SUBSCRIPTION_PLANS = {
  starter: { name: 'Starter', price: 9, annualPrice: 90, branches: 1, items: 75, languages: 3 },
  growth: { name: 'Growth', price: 19, annualPrice: 190, branches: 3, items: null, languages: 6 },
  pro: { name: 'Pro', price: 29, annualPrice: 290, branches: 10, items: null, languages: 6 },
} as const;

// ─── WhatsApp ordering UI labels (public menu) ──────────────────
// No i18n library — labels are resolved by active ?lang= param at render time.
// Usage: WA_LABELS[lang]?.key ?? WA_LABELS['en'].key

export const WA_LABELS: Record<string, Record<string, string>> = {
  en: {
    cart_title:    'Your Order',
    cart_total:    'Total',
    order_type:    'Order type',
    dine_in:       'Dine-in',
    takeaway:      'Takeaway',
    delivery:      'Delivery',
    table_name:    'Table / Name',
    note:          'Note to restaurant',
    whatsapp_cta:  'Order via WhatsApp',
    inapp_cta:     'Place order in-app',
    closed_notice: 'Currently closed',
    closed_sub:    "You can still send your order — they'll reply when they open.",
    clear_cart:    'Clear cart',
    empty_cart:    'Your cart is empty',
    add:           'Add',
    items:         'items',
    view_order:    'View Order',
  },
  id: {
    cart_title:    'Pesanan Anda',
    cart_total:    'Total',
    order_type:    'Jenis pesanan',
    dine_in:       'Makan di tempat',
    takeaway:      'Bawa pulang',
    delivery:      'Pengiriman',
    table_name:    'Meja / Nama',
    note:          'Catatan',
    whatsapp_cta:  'Pesan via WhatsApp',
    inapp_cta:     'Pesan di aplikasi',
    closed_notice: 'Sedang tutup',
    closed_sub:    'Anda masih bisa mengirim pesanan — mereka akan membalas saat buka.',
    clear_cart:    'Kosongkan keranjang',
    empty_cart:    'Keranjang kosong',
    add:           'Tambah',
    items:         'item',
    view_order:    'Lihat Pesanan',
  },
  th: {
    cart_title:    'คำสั่งซื้อ',
    cart_total:    'รวม',
    order_type:    'ประเภทคำสั่งซื้อ',
    dine_in:       'ทานที่ร้าน',
    takeaway:      'กลับบ้าน',
    delivery:      'จัดส่ง',
    table_name:    'โต๊ะ / ชื่อ',
    note:          'หมายเหตุ',
    whatsapp_cta:  'สั่งผ่าน WhatsApp',
    inapp_cta:     'สั่งในแอป',
    closed_notice: 'ปิดทำการ',
    closed_sub:    'คุณยังสามารถส่งคำสั่งซื้อได้ — ร้านจะตอบกลับเมื่อเปิด',
    clear_cart:    'ล้างตะกร้า',
    empty_cart:    'ตะกร้าว่างเปล่า',
    add:           'เพิ่ม',
    items:         'รายการ',
    view_order:    'ดูคำสั่งซื้อ',
  },
  ms: {
    cart_title:    'Pesanan Anda',
    cart_total:    'Jumlah',
    order_type:    'Jenis pesanan',
    dine_in:       'Makan di sini',
    takeaway:      'Bawa balik',
    delivery:      'Penghantaran',
    table_name:    'Meja / Nama',
    note:          'Nota',
    whatsapp_cta:  'Pesan via WhatsApp',
    inapp_cta:     'Pesan dalam app',
    closed_notice: 'Sedang tutup',
    closed_sub:    'Anda masih boleh hantar pesanan — mereka akan balas apabila buka.',
    clear_cart:    'Kosongkan troli',
    empty_cart:    'Troli kosong',
    add:           'Tambah',
    items:         'item',
    view_order:    'Lihat Pesanan',
  },
  vi: {
    cart_title:    'Đơn hàng',
    cart_total:    'Tổng',
    order_type:    'Loại đơn',
    dine_in:       'Dùng tại chỗ',
    takeaway:      'Mang đi',
    delivery:      'Giao hàng',
    table_name:    'Bàn / Tên',
    note:          'Ghi chú',
    whatsapp_cta:  'Đặt qua WhatsApp',
    inapp_cta:     'Đặt trong ứng dụng',
    closed_notice: 'Đang đóng cửa',
    closed_sub:    'Bạn vẫn có thể gửi đơn — họ sẽ phản hồi khi mở cửa.',
    clear_cart:    'Xóa giỏ hàng',
    empty_cart:    'Giỏ hàng trống',
    add:           'Thêm',
    items:         'món',
    view_order:    'Xem Đơn Hàng',
  },
  ar: {
    cart_title:    'طلبك',
    cart_total:    'المجموع',
    order_type:    'نوع الطلب',
    dine_in:       'تناول في المطعم',
    takeaway:      'وجبة خارجية',
    delivery:      'توصيل',
    table_name:    'طاولة / الاسم',
    note:          'ملاحظة',
    whatsapp_cta:  'اطلب عبر واتساب',
    inapp_cta:     'اطلب داخل التطبيق',
    closed_notice: 'مغلق حاليًا',
    closed_sub:    'لا يزال بإمكانك إرسال طلبك — سيردون عند الفتح.',
    clear_cart:    'إفراغ السلة',
    empty_cart:    'السلة فارغة',
    add:           'أضف',
    items:         'عناصر',
    view_order:    'عرض الطلب',
  },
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
