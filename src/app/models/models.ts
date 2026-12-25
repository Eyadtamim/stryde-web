export type CollectionSlug = 'new' | 'women' | 'men' | 'kids' | 'sport' | 'sale';
export type CategorySlug = CollectionSlug | 'bestsellers';
export type ProductType = 'Sneakers' | 'Running' | 'Apparel';
export type BadgeKind = 'NEW' | 'BEST SELLER' | 'EXCLUSIVE' | 'SOLD OUT';
export type Gender = 'Women' | 'Men' | 'Kids';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  type: ProductType;
  gender: Gender;
  collections: CollectionSlug[];
  price: number;
  oldPrice?: number;
  badge?: BadgeKind;
  bestSeller?: boolean;
  soldOut?: boolean;
  description: string;
  images: string[];
  colors: ProductColor[];
  colorTags: string[];
  sizes: string[];
  outOfStockSizes?: string[];
  stock?: number;
  featuredOrder: number;
  createdAt: string;
}

export interface CategoryConfig {
  slug: CategorySlug;
  title: string;
  tagline: string;
}

export interface PriceRange {
  id: string;
  label: string;
  min: number;
  max: number;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  category: string;
  image: string;
  price: number;
  size: string;
  color: string;
  qty: number;
}

export interface AppliedPromo {
  code: string;
  percent: number;
  label: string;
}

export type DeliveryMethod = 'standard' | 'express';
export type PayMethod = 'card' | 'paypal' | 'applepay';

export interface ShippingDetails {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  street: string;
  apt: string;
  city: string;
  governorate: string;
  postalCode: string;
  country: string;
  saveAddress: boolean;
}

export interface PaymentDetails {
  method: PayMethod;
  cardNumber: string;
  cardName: string;
  expiry: string;
  cvc: string;
  saveCard: boolean;
}

export interface User {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dob: string;
  country: string;
  role: 'customer' | 'admin';
  memberSince: string;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  category: string;
  image: string;
  price: number;
  size: string;
  color: string;
  qty: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  email: string;
  shipping: ShippingDetails;
  delivery: DeliveryMethod;
  deliveryLabel: string;
  deliveryEstimate: string;
  paymentLabel: string;
  paymentLast4: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode: string | null;
  shippingCost: number;
  total: number;
  status: 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
  statusStep: number;
}

export function formatMoney(value: number): string {
  return '$' + value.toFixed(2);
}

export interface AdminStatsTotals {
  revenue: number;
  orders: number;
  units: number;
  averageOrderValue: number;
  customers: number;
  products: number;
}

export interface AdminStatusRow {
  status: string;
  count: number;
  revenue: number;
}

export interface AdminRevenuePoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface AdminTopProduct {
  productId: string;
  name: string;
  slug: string;
  units: number;
  revenue: number;
}

export interface AdminLowStock {
  id: string;
  slug: string;
  name: string;
  stock: number;
  price: number;
  image: string;
}

export interface AdminStats {
  range: { days: number; since: string };
  totals: AdminStatsTotals;
  ordersByStatus: AdminStatusRow[];
  revenueSeries: AdminRevenuePoint[];
  topProducts: AdminTopProduct[];
  lowStock: AdminLowStock[];
  recentOrders: Order[];
}
