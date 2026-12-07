import { Component, computed, input } from '@angular/core';

import { avatarColors, initials } from '../core/format';

@Component({
  selector: 'app-avatar',
  host: { class: 'inline-flex shrink-0' },
  template: `
    <span
      aria-hidden="true"
      class="flex size-9 items-center justify-center rounded-[10px] text-xs font-bold"
      [class]="neutral() ? 'bg-soft text-ink-2' : 'avatar-tile'"
      [style.--av-bg]="neutral() ? null : colors().bg"
      [style.--av-fg]="neutral() ? null : colors().fg"
      >{{ text() }}</span
    >
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly colorKey = input(0);
  /** Overrides the initials, e.g. "⇄" for transfers (shown in neutral grey) */
  readonly label = input<string>();

  protected readonly neutral = computed(() => this.label() === '⇄');
  protected readonly text = computed(() => this.label() ?? initials(this.name()));
  protected readonly colors = computed(() => avatarColors(this.colorKey()));
}
