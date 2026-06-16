// Mirror your FastAPI schemas exactly

export interface WhatsAppConfig {
  enabled: boolean;
  phone_number: string;
  greeting: string;
  order_types: Array<'dine_in' | 'takeaway' | 'delivery'>;
  business_hours_enabled: boolean;
  business_hours: Record<string, { open: string; close: string }>;
}

export interface Owner {
  id: string;
  clerk_user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  subscription_plan: 'starter' | 'growth' | 'pro' | null;
  subscription_status:
    | 'incomplete'
    | 'trialing'
    | 'active'
    | 'past_due'
    | 'paused'
    | 'canceled';
  billing_cycle: 'monthly' | 'annual' | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  last_payment_at: string | null;
  branch_limit: number;
  created_at: string;
}

export interface Branch {
  id: string;
  business_id: string;
  name: string;
  slug: string;
  slug_locked: boolean;
  logo_url: string | null;
  theme_color: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  currency: string;
  timezone: string;
  is_active: boolean;
  ordering_enabled: boolean;
  kitchen_pin_set: boolean;
  cashier_pin_set: boolean;
  // Populated only when whatsapp ordering is enabled on the branch; null otherwise
  whatsapp_config: WhatsAppConfig | null;
  created_at: string;
}

export interface Category {
  id: string;
  branch_id: string;
  name: Record<string, string>; // {"en": "Starters", "th": "..."}
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: Record<string, string>;
  description: Record<string, string> | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  display_order: number;
  prep_time_min: number | null;
  tags: string[] | null;
  tax_percent: number;
  deal_price: number | null;
  deal_label: string | null;
  deal_active: boolean;
  created_at: string;
}

export interface CategoryWithItems extends Category {
  items: MenuItem[];
}

export interface AnalyticsDashboard {
  total_scans: number;
  unique_visitors: number;
  returning_visitors: number | null;  // null = gated (Starter)
  scans_by_period: { date: string; count: number }[];
  top_items: { item_id: string; item_name: string; view_count: number }[];
  total_item_views: number;
  language_breakdown: { language: string; count: number; percentage: number }[] | null;
  peak_hours: { hour: number; count: number }[] | null;
  referrer_breakdown: { referrer: string; count: number; percentage: number }[] | null;
  days: number;
}

// Extend Clerk's session claims type
declare global {
  interface CustomJwtSessionClaims {
    metadata?: {
      onboardingComplete?: boolean;
    };
  }
}
