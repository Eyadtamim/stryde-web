import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map } from 'rxjs';
import { AdminStats, AdminRevenuePoint, AdminTopProduct, Order, Product } from '../models/models';
import { apiUrl } from './api.config';

export interface ProductInput {
  name: string;
  slug?: string;
  category: string;
  type: string;
  gender: string;
  collections: string[];
  price: number;
  oldPrice?: number | null;
  stock: number;
  description: string;
  images: string[];
  colors: { name: string; hex: string }[];
  colorTags: string[];
  sizes: string[];
  outOfStockSizes: string[];
  badge?: string | null;
  bestSeller: boolean;
  soldOut: boolean;
  featuredOrder: number;
}

export interface UploadedImage {
  url: string;
  path: string;
  filename: string;
  size: number;
  mimetype: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  listProducts(search = ''): Observable<Product[]> {
    let params = new HttpParams().set('limit', '100').set('includeInactive', 'true');
    if (search.trim()) params = params.set('search', search.trim());
    return this.http
      .get<{ items: Product[] }>(apiUrl('/products'), { params })
      .pipe(map((response) => response.items ?? []));
  }

  getProduct(id: string): Observable<Product> {
    return this.http
      .get<{ product: Product }>(apiUrl(`/products/${encodeURIComponent(id)}`))
      .pipe(map((response) => response.product));
  }

  createProduct(input: ProductInput): Observable<Product> {
    return this.http
      .post<{ product: Product }>(apiUrl('/products'), input)
      .pipe(map((response) => response.product));
  }

  updateProduct(id: string, input: Partial<ProductInput>): Observable<Product> {
    return this.http
      .patch<{ product: Product }>(apiUrl(`/products/${encodeURIComponent(id)}`), input)
      .pipe(map((response) => response.product));
  }

  deleteProduct(id: string): Observable<{ deleted: boolean }> {
    // Hard delete: the API soft-deletes by default (isActive=false), which left the row in this
    // admin list because it loads with includeInactive=true. Ask for the real delete instead.
    return this.http.delete<{ deleted: boolean }>(
      apiUrl(`/products/${encodeURIComponent(id)}?hard=true`),
    );
  }

  uploadImage(file: File): Observable<UploadedImage> {
    const body = new FormData();
    body.append('image', file);
    return this.http.post<UploadedImage>(apiUrl('/uploads/product-image'), body);
  }

  listOrders(status = ''): Observable<Order[]> {
    let params = new HttpParams().set('limit', '100');
    if (status) params = params.set('status', status);
    return this.http
      .get<{ items: Order[] }>(apiUrl('/orders/admin/all'), { params })
      .pipe(map((response) => response.items ?? []));
  }

  getStats(days = 30): Observable<AdminStats> {
    const params = new HttpParams().set('days', String(days));
    return this.http.get<AdminStats>(apiUrl('/admin/stats'), { params }).pipe(
      catchError(() => this.deriveStats(days)),
    );
  }

  /** Build the overview from the endpoints every API version already has. */
  private deriveStats(days: number): Observable<AdminStats> {
    return forkJoin({ orders: this.listOrders(), products: this.listProducts() }).pipe(
      map(({ orders, products }) => {
        const DAY_MS = 24 * 60 * 60 * 1000;
        const counted = orders.filter((order) => order.status !== 'Cancelled');
        const revenue = counted.reduce((sum, order) => sum + order.total, 0);
        const units = counted.reduce(
          (sum, order) => sum + order.items.reduce((line, item) => line + item.qty, 0),
          0,
        );
        const statuses = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

        const now = new Date();
        const startMs =
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
          (days - 1) * DAY_MS;
        const start = new Date(startMs);

        const series: AdminRevenuePoint[] = [];
        for (let index = 0; index < days; index += 1) {
          const day = new Date(startMs + index * DAY_MS);
          const key = day.toISOString().slice(0, 10);
          const sameDay = counted.filter((order) => order.createdAt.slice(0, 10) === key);
          series.push({
            date: key,
            revenue: sameDay.reduce((sum, order) => sum + order.total, 0),
            orders: sameDay.length,
          });
        }

        const byProduct = new Map<string, AdminTopProduct>();
        for (const order of counted) {
          for (const item of order.items) {
            const row = byProduct.get(item.productId) ?? {
              productId: item.productId,
              name: item.name,
              slug: item.slug,
              units: 0,
              revenue: 0,
            };
            row.units += item.qty;
            row.revenue += item.price * item.qty;
            byProduct.set(item.productId, row);
          }
        }

        return {
          range: { days, since: start.toISOString() },
          totals: {
            revenue,
            orders: counted.length,
            units,
            averageOrderValue: counted.length ? revenue / counted.length : 0,
            customers: new Set(orders.map((order) => order.email)).size,
            products: products.length,
          },
          ordersByStatus: statuses.map((status) => ({
            status,
            count: orders.filter((order) => order.status === status).length,
            revenue: orders
              .filter((order) => order.status === status)
              .reduce((sum, order) => sum + order.total, 0),
          })),
          revenueSeries: series,
          topProducts: [...byProduct.values()].sort((a, b) => b.units - a.units).slice(0, 5),
          lowStock: products
            .filter((product) => (product.stock ?? 0) <= 5)
            .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
            .slice(0, 6)
            .map((product) => ({
              id: product.id,
              slug: product.slug,
              name: product.name,
              stock: product.stock ?? 0,
              price: product.price,
              image: product.images?.[0] ?? '',
            })),
          recentOrders: [...orders]
            .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
            .slice(0, 8),
        } satisfies AdminStats;
      }),
    );
  }

  updateOrderStatus(orderNumber: string, status: string): Observable<Order> {
    return this.http
      .patch<{ order: Order }>(apiUrl(`/orders/${encodeURIComponent(orderNumber)}/status`), { status })
      .pipe(map((response) => response.order));
  }
}
