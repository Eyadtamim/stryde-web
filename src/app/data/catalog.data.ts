import { CategoryConfig, CategorySlug, PriceRange } from '../models/models';

export const CATEGORY_CONFIG: Record<CategorySlug, CategoryConfig> = {
  new: { slug: 'new', title: 'New Arrivals', tagline: 'Fresh drops, first look.' },
  women: { slug: 'women', title: 'Women', tagline: 'Performance essentials, cut for movement.' },
  men: { slug: 'men', title: 'Men', tagline: 'Built for the everyday grind.' },
  kids: { slug: 'kids', title: 'Kids', tagline: 'Small strides, big energy.' },
  sport: { slug: 'sport', title: 'Sport', tagline: 'Engineered for movement.' },
  sale: { slug: 'sale', title: 'Sale', tagline: 'Limited-time markdowns on essentials.' },
  bestsellers: { slug: 'bestsellers', title: 'Best Sellers', tagline: 'The styles everyone keeps coming back to.' },
};

export const CATEGORY_SLUGS: CategorySlug[] = ['new', 'women', 'men', 'kids', 'sport', 'sale'];

export const PRICE_RANGES: PriceRange[] = [
  { id: 'under-50', label: 'Under $50', min: 0, max: 49.99 },
  { id: '50-100', label: '$50 – $100', min: 50, max: 100 },
  { id: '100-150', label: '$100 – $150', min: 100.01, max: 150 },
  { id: 'over-150', label: 'Over $150', min: 150.01, max: Number.POSITIVE_INFINITY },
];

export const PROMO_CODES: Record<string, { percent: number; label: string }> = {
  STRYDE10: { percent: 0.1, label: '10% off' },
  WELCOME15: { percent: 0.15, label: '15% off' },
  RUN20: { percent: 0.2, label: '20% off' },
};

export const FREE_SHIPPING_THRESHOLD = 75;
export const STANDARD_SHIPPING_FEE = 7.95;
export const EXPRESS_SHIPPING_FEE = 12;

export const COUNTRIES = ['Egypt', 'United Arab Emirates', 'Saudi Arabia', 'United Kingdom', 'United States'];
