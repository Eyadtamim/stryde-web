import { Injectable, signal } from '@angular/core';

export type ToastKind = 'ok' | 'err' | 'info';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  show(message: string, kind: ToastKind = 'ok'): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list.slice(-2), { id, message, kind }]);
    setTimeout(() => this.dismiss(id), 3600);
  }

  ok(message: string): void {
    this.show(message, 'ok');
  }

  err(message: string): void {
    this.show(message, 'err');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
