import { ChangeDetectionStrategy, Component, HostListener, input, output, signal } from '@angular/core';
import { Icon } from './icon';

type GuideTab = 'shoes' | 'apparel';

interface ShoeRow {
  eu: string;
  w: string;
  m: string;
  uk: string;
  cm: string;
}

interface ApparelRow {
  size: string;
  chest: string;
  waist: string;
  length: string;
}

const SHOE_ROWS: ShoeRow[] = [
  { eu: '36', w: '6', m: '4.5', uk: '3.5', cm: '22.5' },
  { eu: '38', w: '7.5', m: '6', uk: '5', cm: '24.0' },
  { eu: '40', w: '9', m: '7.5', uk: '6.5', cm: '25.5' },
  { eu: '42', w: '10.5', m: '9', uk: '8', cm: '27.0' },
  { eu: '44', w: '12', m: '10.5', uk: '9.5', cm: '28.5' },
];

const APPAREL_ROWS: ApparelRow[] = [
  { size: 'XS', chest: '84–88', waist: '68–72', length: '66' },
  { size: 'S', chest: '88–94', waist: '72–78', length: '68' },
  { size: 'M', chest: '94–100', waist: '78–84', length: '70' },
  { size: 'L', chest: '100–106', waist: '84–90', length: '72' },
  { size: 'XL', chest: '106–112', waist: '90–96', length: '74' },
  { size: 'XXL', chest: '112–118', waist: '96–102', length: '76' },
];

@Component({
  selector: 'app-size-guide',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="onBackdrop($event)" role="presentation">
        <div
          class="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="size-guide-title"
          (click)="$event.stopPropagation()"
        >
          <div class="modal-head">
            <div>
              <h3 id="size-guide-title">Size guide</h3>
              <p>Measurements in centimetres. If you're between sizes, go up for a relaxed fit.</p>
            </div>
            <button class="modal-x" type="button" (click)="closed.emit()" aria-label="Close size guide">
              <app-icon name="x" />
            </button>
          </div>

          <div class="modal-tabs" role="tablist" aria-label="Size guide category">
            <button
              class="modal-tab"
              type="button"
              role="tab"
              [class.on]="tab() === 'shoes'"
              [attr.aria-selected]="tab() === 'shoes'"
              (click)="tab.set('shoes')"
            >
              Shoes
            </button>
            <button
              class="modal-tab"
              type="button"
              role="tab"
              [class.on]="tab() === 'apparel'"
              [attr.aria-selected]="tab() === 'apparel'"
              (click)="tab.set('apparel')"
            >
              Apparel
            </button>
          </div>

          <div class="table-scroll">
            @if (tab() === 'shoes') {
              <table class="size-table">
                <thead>
                  <tr>
                    <th>EU</th>
                    <th>US Women</th>
                    <th>US Men</th>
                    <th>UK</th>
                    <th>Foot length (cm)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of shoeRows; track row.eu) {
                    <tr>
                      <td>{{ row.eu }}</td>
                      <td>{{ row.w }}</td>
                      <td>{{ row.m }}</td>
                      <td>{{ row.uk }}</td>
                      <td>{{ row.cm }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            } @else {
              <table class="size-table">
                <thead>
                  <tr>
                    <th>Size</th>
                    <th>Chest (cm)</th>
                    <th>Waist (cm)</th>
                    <th>Body length (cm)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of apparelRows; track row.size) {
                    <tr>
                      <td>{{ row.size }}</td>
                      <td>{{ row.chest }}</td>
                      <td>{{ row.waist }}</td>
                      <td>{{ row.length }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>

          <p class="modal-note">
            Sneakers run true to size. Apparel has a relaxed, unisex-style fit — size down for a closer cut.
            Still unsure? Ask STRYDE AI your usual size and we'll match it to your Fit Profile.
          </p>
        </div>
      </div>
    }
  `,
})
export class SizeGuide {
  readonly open = input(false);
  readonly closed = output<void>();

  protected readonly tab = signal<GuideTab>('shoes');
  protected readonly shoeRows = SHOE_ROWS;
  protected readonly apparelRows = APPAREL_ROWS;

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.closed.emit();
  }

  protected onBackdrop(event: Event): void {
    if (event.target === event.currentTarget) this.closed.emit();
  }
}
