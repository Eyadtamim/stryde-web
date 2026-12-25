import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { ToastService } from '../../core/toast.service';
import { AdminRevenuePoint, AdminStats, formatMoney } from '../../models/models';

const RANGES = [7, 30, 90];

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin.css', './admin-dashboard.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboard {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly loading = signal(true);
  protected readonly days = signal(30);
  protected readonly ranges = RANGES;

  protected readonly peak = computed(() => {
    const series = this.stats()?.revenueSeries ?? [];
    return Math.max(0, ...series.map((point) => point.revenue));
  });

  private readonly peakScale = computed(() => Math.max(1, this.peak()));

  protected readonly statusTotal = computed(() =>
    (this.stats()?.ordersByStatus ?? []).reduce((sum, row) => sum + row.count, 0),
  );

  constructor() {
    inject(Title).setTitle('Overview — STRYDE admin');
    this.reload();
  }

  protected reload(): void {
    this.loading.set(true);
    this.admin.getStats(this.days()).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.err('Could not load the store overview');
      },
    });
  }

  protected setRange(event: Event): void {
    this.days.set(Number((event.target as HTMLSelectElement).value) || 30);
    this.reload();
  }

  protected money(value: number): string {
    return formatMoney(value ?? 0);
  }

  protected barHeight(point: AdminRevenuePoint): string {
    const share = (point.revenue / this.peakScale()) * 100;
    return `${Math.max(point.revenue > 0 ? 4 : 1, share)}%`;
  }

  protected showLabel(index: number, total: number): boolean {
    if (total <= 10) return true;
    return index % Math.ceil(total / 8) === 0;
  }

  protected dayLabel(date: string): string {
    const parsed = new Date(`${date}T00:00:00Z`);
    return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }

  protected placedOn(value: string): string {
    const date = new Date(value);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  protected share(count: number): number {
    const total = this.statusTotal();
    return total > 0 ? Math.round((count / total) * 100) : 0;
  }
}
