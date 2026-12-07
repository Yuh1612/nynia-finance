import { Component, computed, input, model } from '@angular/core';

const MAX = 999_999_999_999_999; // 15 digits, same cap as the API

/**
 * Text box that shows "1.250.000" while typing and exposes a plain number (null when empty).
 * Shortcuts: the "000" button multiplies by 1.000; on a keyboard "50k" → 50.000 and "2m" → 2.000.000.
 */
@Component({
  selector: 'app-money-input',
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-2" [class.flex-col]="zerosBelow()">
      <input
        [id]="inputId()"
        type="text"
        [attr.inputmode]="allowNegative() ? 'text' : 'numeric'"
        autocomplete="off"
        class="min-w-0 flex-1"
        [class]="inputClass()"
        [placeholder]="placeholder()"
        [value]="display()"
        (input)="onInput($event)"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-invalid]="invalid() || null"
      />
      @if (zeros()) {
        <button
          type="button"
          class="h-10 shrink-0 rounded-full border border-line bg-soft px-4 text-sm font-semibold text-ink-2 tabular-nums active:bg-line disabled:opacity-40"
          aria-label="Thêm 3 số 0"
          [disabled]="!value()"
          (pointerdown)="$event.preventDefault()"
          (click)="addZeros()"
        >
          000
        </button>
      }
    </div>
  `,
})
export class MoneyInput {
  readonly value = model<number | null>(null);
  readonly allowNegative = input(false);
  readonly inputId = input<string>();
  readonly inputClass = input('field tabular-nums');
  readonly placeholder = input('0');
  readonly ariaLabel = input<string>();
  readonly invalid = input(false);
  /** Show the "000" button (kept from stealing focus, so the iPhone keyboard stays open) */
  readonly zeros = input(false);
  readonly zerosBelow = input(false);

  protected readonly display = computed(() => format(this.value()));

  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const raw = el.value.trim().toLowerCase();
    const negative = this.allowNegative() && raw.startsWith('-');
    const factor = raw.endsWith('k') ? 1_000 : raw.endsWith('m') ? 1_000_000 : 1;
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
    const abs = digits ? Math.min(Number(digits) * factor, MAX) : null;
    const next = abs === null ? null : negative ? -abs : abs;
    this.value.set(next);
    // Re-format in place; keep a lone "-" so negative numbers can be typed
    el.value = next === null ? (negative ? '-' : '') : format(next);
  }

  protected addZeros(): void {
    const v = this.value();
    if (!v || Math.abs(v) * 1000 > MAX) return;
    this.value.set(v * 1000);
  }
}

function format(v: number | null): string {
  if (v === null) return '';
  return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('vi-VN');
}
