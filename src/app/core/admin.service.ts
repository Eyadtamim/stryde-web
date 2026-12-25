import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Order, Product } from '../models/models';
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
    return this.http.delete<{ deleted: boolean }>(apiUrl(`/products/${encodeURIComponent(id)}`));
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

  updateOrderStatus(orderNumber: string, status: string): Observable<Order> {
    return this.http
      .patch<{ order: Order }>(apiUrl(`/orders/${encodeURIComponent(orderNumber)}/status`), { status })
      .pipe(map((response) => response.order));
  }
}
