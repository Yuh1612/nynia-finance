import { Component, computed, input, model } from '@angular/core';

/** Text box that shows "1.250.000" while typing and exposes a plain number (null when empty). */
@Component({
  selector: 'app-money-input',
  host: { class: 'block' },
  template: `
    <input
      [id]="inputId()"
      type="text"
      [attr.inputmode]="allowNegative() ? 'text' : 'numeric'"
      autocomplete="off"
      [class]="inputClass()"
      [placeholder]="placeholder()"
      [value]="display()"
      (input)="onInput($event)"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-invalid]="invalid() || null"
    />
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

  protected readonly display = computed(() => {
    const v = this.value();
    if (v === null) return '';
    return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('vi-VN');
  });

  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const negative = this.allowNegative() && el.value.trim().startsWith('-');
    const digits = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
    const next = digits ? Number(digits) * (negative ? -1 : 1) : null;
    this.value.set(next);
    // Re-format in place; keep a lone "-" so negative numbers can be typed
    el.value = next === null ? (negative ? '-' : '') : (next < 0 ? '-' : '') + Math.abs(next).toLocaleString('vi-VN');
  }
}
