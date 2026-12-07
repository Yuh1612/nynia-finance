import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { addMonths, money, monthKey, monthLabel, shortMoney, signedMoney } from '../../core/format';
import { ACCOUNT_GROUPS, accountTypeLabel } from '../../core/models';
import { Icon } from '../../layout/icon';
import { Avatar } from '../../ui/avatar';
import { TxItem } from '../../ui/tx-item';

@Component({
  selector: 'app-overview-page',
  imports: [RouterLink, Icon, Avatar, TxItem],
  templateUrl: './overview.html',
})
export class OverviewPage {
  private readonly api = inject(Api);
  private readonly auth = inject(AuthService);

  protected readonly month = signal(monthKey());
  protected readonly isCurrentMonth = computed(() => this.month() === monthKey());
  protected readonly data = resource({
    params: () => this.month(),
    loader: ({ params }) => this.api.overview(params),
  });

  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ').at(-1) ?? '');
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  });

  /** Share of total assets per group, for the stacked bar on the dark card */
  protected readonly groups = computed(() => {
    const d = this.data.value();
    if (!d) return [];
    const positive = d.accounts.reduce((s, a) => s + Math.max(0, a.balance), 0) || 1;
    return ACCOUNT_GROUPS.map((g) => {
      const value = d.accounts.filter((a) => g.types.includes(a.type)).reduce((s, a) => s + a.balance, 0);
      const share = (Math.max(0, value) / positive) * 100;
      // Shown as "<1%" in the template rather than a misleading "0%"
      return { ...g, value, pct: share < 1 ? 0.5 : Math.round(share) };
    }).filter((g) => g.value > 0);
  });

  protected readonly allocation = computed(() => {
    const d = this.data.value();
    if (!d) return [];
    const max = Math.max(1, ...d.accounts.map((a) => a.balance));
    return [...d.accounts]
      .sort((a, b) => b.balance - a.balance)
      .map((a) => ({ ...a, typeLabel: accountTypeLabel(a.type), pct: Math.max(2, (Math.max(0, a.balance) / max) * 100) }));
  });

  protected readonly chart = computed(() => {
    const d = this.data.value();
    if (!d) return [];
    const max = Math.max(1, ...d.history.flatMap((h) => [h.income, h.expense]));
    return d.history.map((h) => ({
      ...h,
      label: monthLabel(h.month, true),
      incomePct: (h.income / max) * 100,
      expensePct: (h.expense / max) * 100,
    }));
  });

  protected readonly savings = computed(() => {
    const t = this.data.value()?.totals;
    return t ? t.income - t.expense : 0;
  });

  protected readonly money = money;
  protected readonly signedMoney = signedMoney;
  protected readonly shortMoney = shortMoney;
  protected readonly monthLabel = monthLabel;

  protected shift(delta: number): void {
    this.month.update((m) => addMonths(m, delta));
  }
}
