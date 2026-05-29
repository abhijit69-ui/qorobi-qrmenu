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
}
