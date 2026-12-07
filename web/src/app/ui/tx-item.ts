import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { shortStamp, signedMoney, time, vnd } from '../core/format';
import { Tx } from '../core/models';
import { Avatar } from './avatar';

/** One transaction row, as in the mockup lists. `meta` picks what the grey second line shows. */
@Component({
  selector: 'app-tx-item',
  imports: [RouterLink, Avatar],
  template: `
    <a [routerLink]="['/transactions', tx().id]" class="flex min-h-14 items-center gap-3 py-2.5 hover:bg-soft/60">
      @if (tx().type === 'transfer') {
        <app-avatar [name]="tx().accountName" label="⇄" />
      } @else {
        <app-avatar [name]="tx().accountName" [colorKey]="tx().accountId" />
      }
      <div class="min-w-0 flex-1">
        <div class="truncate text-sm font-medium">{{ title() }}</div>
        <div class="truncate text-xs text-mute">{{ meta() }}</div>
      </div>
      <span class="text-sm font-semibold whitespace-nowrap tabular-nums" [class]="amountClass()">{{ amountText() }}</span>
    </a>
  `,
})
export class TxItem {
  readonly tx = input.required<Tx>();
  /** 'time': "VPBank · Ăn uống · 08:05"; 'date': "VPBank · 03/12" */
  readonly stamp = input<'time' | 'date'>('date');

  protected readonly title = computed(() => {
    const t = this.tx();
    if (t.description) return t.description;
    if (t.type === 'transfer') return `${t.accountName} → ${t.toAccountName}`;
    return t.categoryName ?? (t.type === 'expense' ? 'Chi tiêu' : 'Thu nhập');
  });

  protected readonly meta = computed(() => {
    const t = this.tx();
    const where = t.type === 'transfer' ? `${t.accountName} → ${t.toAccountName}` : t.accountName;
    const what =
      t.status === 'pending'
        ? 'chờ xác nhận'
        : t.type === 'transfer'
          ? 'chuyển nội bộ'
          : t.excludeFromStats
            ? 'không tính'
            : t.categoryName;
    const when = this.stamp() === 'time' ? time(t.occurredAt) : shortStamp(t.occurredAt);
    return [where, what, when].filter(Boolean).join(' · ');
  });

  protected readonly amountText = computed(() => {
    const t = this.tx();
    if (t.status === 'pending' && t.amount === 0) return '—';
    if (t.type === 'transfer' || t.excludeFromStats) return vnd(t.amount);
    return signedMoney(t.type === 'expense' ? -t.amount : t.amount).replace(' ₫', '');
  });

  protected readonly amountClass = computed(() => {
    const t = this.tx();
    if (t.status === 'pending') return 'text-[#b54708]';
    if (t.type === 'transfer' || t.excludeFromStats) return 'text-mute';
    return t.type === 'income' ? 'text-income' : 'text-ink';
  });
}
