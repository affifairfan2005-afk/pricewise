export interface Store {
  id: string;
  name: string;
  slug: string;
  color: string;
  rating: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  image_url: string;
  specs: Record<string, string>;
}

export interface StorePrice {
  id: string;
  product_id: string;
  store_id: string;
  price: number;
  in_stock: boolean;
  url: string;
  updated_at: string;
}

export interface PricePoint {
  captured_on: string;
  price: number;
}

export interface Offer {
  store: Store;
  price: number;
  inStock: boolean;
  url: string;
  updatedAt: string;
}

export interface ProductWithPrices {
  product: Product;
  offers: Offer[];
  bestPrice: number | null;
  worstPrice: number | null;
  avgPrice: number | null;
  history: PricePoint[];
  prevBest: number | null;
  atAllTimeLow: boolean;
  inStockOffers: Offer[];
}

export interface Review {
  id: string;
  product_id: string;
  store_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  author_email?: string;
}

export interface Filters {
  query: string;
  category: string;
  storeId: string;
  onlyDeals: boolean;
  inStockOnly: boolean;
  sort: SortKey;
}

export type SortKey = 'best-value' | 'price-low' | 'price-high' | 'name' | 'drop';
