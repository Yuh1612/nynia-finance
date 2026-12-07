import { Component, computed, input } from '@angular/core';

import { avatarColors, initials } from '../core/format';

@Component({
  selector: 'app-avatar',
  host: { class: 'inline-flex shrink-0' },
  template: `
    <span
      aria-hidden="true"
      class="flex size-9 items-center justify-center rounded-[10px] text-xs font-bold"
      [style.background]="colors().bg"
      [style.color]="colors().fg"
      >{{ text() }}</span
    >
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly colorKey = input(0);
  /** Overrides the initials, e.g. "⇄" for transfers */
  readonly label = input<string>();

  protected readonly text = computed(() => this.label() ?? initials(this.name()));
  protected readonly colors = computed(() =>
    this.label() === '⇄' ? { bg: '#f1f2f4', fg: '#374151' } : avatarColors(this.colorKey()),
  );
}
