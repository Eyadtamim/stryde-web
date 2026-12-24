import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div [class]="'toast ' + t.kind" role="status">
          <i></i>
          <span class="t-msg">{{ t.message }}</span>
          <button
            class="t-x"
            type="button"
            (click)="toasts.dismiss(t.id)"
            aria-label="Dismiss notification"
          >
            <app-icon name="x" />
          </button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toasts = inject(ToastService);
}
