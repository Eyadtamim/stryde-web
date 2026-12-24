import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg class="ic" aria-hidden="true"><use [attr.href]="href()"></use></svg>`,
  styles: [':host{display:inline-flex;align-items:center;justify-content:center;flex:none}'],
})
export class Icon {
  readonly name = input.required<string>();
  protected readonly href = computed(() => '/icons.svg#i-' + this.name());
}
