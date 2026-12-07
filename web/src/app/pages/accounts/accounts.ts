import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { money, shortStamp } from '../../core/format';
import { ACCOUNT_GROUPS, Account, accountTypeLabel } from '../../core/models';
import { Icon } from '../../layout/icon';
import { Avatar } from '../../ui/avatar';

@Component({
  selector: 'app-accounts-page',
  imports: [NgTemplateOutlet, RouterLink, Icon, Avatar],
  template: `
    <header class="mb-5 flex items-center justify-between gap-3">
      <h1 class="text-2xl font-bold tracking-tight md:text-[28px]">Nguồn tiền</h1>
      <a routerLink="/accounts/new" class="btn btn-pri rounded-full md:rounded-lg"><app-icon name="plus" [size]="16" /> Thêm</a>
    </header>

    @if (accounts.error()) {
      <div class="card text-sm text-expense" role="alert">
        Không tải được danh sách. <button type="button" class="font-semibold underline" (click)="accounts.reload()">Thử lại</button>
      </div>
    } @else if (accounts.value(); as list) {
      @if (list.length === 0) {
        <section class="card text-center">
          <p class="text-sm text-ink-2">Chưa có nguồn tiền nào. Thêm VPBank, BIDV, MoMo, tiền mặt… kèm số dư hiện tại.</p>
          <a routerLink="/accounts/new" class="btn btn-pri mt-4">Thêm nguồn tiền đầu tiên</a>
        </section>
      } @else {
        <div class="mb-5 flex items-baseline justify-between rounded-phone-card bg-surface px-4 py-3 md:card">
          <span class="text-sm text-mute">Tổng cộng</span>
          <span class="text-lg font-bold tabular-nums">{{ money(total()) }}</span>
        </div>

        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
          @for (g of groups(); track g.label) {
            <section>
              <div class="grp-title"><span>{{ g.label }}</span><span class="tabular-nums">{{ money(g.total) }}</span></div>
              <div class="rounded-phone-card bg-surface px-4 md:rounded-card md:border md:border-line">
                @for (a of g.items; track a.id) {
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: a }" />
                }
              </div>
            </section>
          }
        </div>

        @if (archived().length) {
          <details class="mt-6">
            <summary class="cursor-pointer px-1 text-sm font-medium text-mute">Đã ẩn ({{ archived().length }})</summary>
            <div class="mt-2 rounded-phone-card bg-surface px-4 opacity-75 md:rounded-card md:border md:border-line">
              @for (a of archived(); track a.id) {
                <ng-container *ngTemplateOutlet="row; context: { $implicit: a }" />
              }
            </div>
          </details>
        }

        <p class="mt-6 max-w-prose px-1 text-xs text-mute">
          Số dư = số dư ban đầu bạn nhập + các giao dịch từ thời điểm đó. Chứng khoán và quỹ sẽ có giá trị theo giá thị trường ở giai đoạn 4.
        </p>
      }
    } @else {
      <div class="h-48 animate-pulse rounded-card bg-line" aria-busy="true" aria-label="Đang tải"></div>
    }

    <ng-template #row let-a>
      <a [routerLink]="['/accounts', a.id]" class="flex min-h-14 items-center gap-3 border-b border-soft py-2.5 last:border-b-0">
        <app-avatar [name]="a.name" [colorKey]="a.id" />
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium">{{ a.name }}</div>
          <div class="truncate text-xs text-mute">{{ meta(a) }}</div>
        </div>
        <span class="shrink-0 text-sm font-semibold tabular-nums" [class.text-expense]="a.balance < 0">{{ money(a.balance).replace(" ₫", "") }}</span>
        <span class="text-mute" aria-hidden="true">›</span>
      </a>
    </ng-template>
  `,
})
export class AccountsPage {
  private readonly api = inject(Api);

  protected readonly accounts = resource({ loader: () => this.api.accounts() });
  protected readonly money = money;

  private readonly active = computed(() => (this.accounts.value() ?? []).filter((a) => !a.archived));
  protected readonly archived = computed(() => (this.accounts.value() ?? []).filter((a) => a.archived));
  protected readonly total = computed(() => (this.accounts.value() ?? []).reduce((s, a) => s + a.balance, 0));
  protected readonly groups = computed(() =>
    ACCOUNT_GROUPS.map((g) => {
      const items = this.active().filter((a) => g.types.includes(a.type));
      return { label: g.label, items, total: items.reduce((s, a) => s + a.balance, 0) };
    }).filter((g) => g.items.length),
  );

  protected meta(a: Account): string {
    const type = accountTypeLabel(a.type);
    return a.lastTxAt ? `${type} · ${a.txCount} giao dịch · gần nhất ${shortStamp(a.lastTxAt)}` : `${type} · chưa có giao dịch`;
  }
}
