export interface WhatsAppConfigPublic {
  enabled: boolean;
  phone_number: string;
  greeting: string;
  order_types: Array<'dine_in' | 'takeaway' | 'delivery'>;
  business_hours_enabled: boolean;
  business_hours: Record<string, { open: string; close: string }>;
}

export interface PublicMenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  prep_time_min: number | null;
  tags: string[] | null;
  tax_percent: number;
  deal_price: number | null;
  deal_label: string | null;
  deal_active: boolean;
}

export interface PublicCategory {
  id: string;
  name: string;
  items: PublicMenuItem[];
}

export interface PublicBranch {
  id: string;
  business_id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  theme_color: string;
  address: string | null;
  currency: string;
  timezone: string;
  ordering_enabled: boolean;
  white_label: boolean;
  // Populated only when whatsapp ordering is enabled on the branch; null otherwise
  whatsapp_config: WhatsAppConfigPublic | null;
}
