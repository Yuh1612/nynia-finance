import { Component, computed, effect, inject, input, resource, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { dayKey, dayLabel, signedMoney } from '../../core/format';
import { Tx, TxFilter } from '../../core/models';
import { Icon } from '../../layout/icon';
import { TxItem } from '../../ui/tx-item';

const PAGE = 50;

@Component({
  selector: 'app-transactions-page',
  imports: [RouterLink, Icon, TxItem],
  template: `
    <div class="mx-auto max-w-3xl">
      <header class="mb-4 flex items-center justify-between gap-3">
        <h1 class="text-2xl font-bold tracking-tight md:text-[28px]">Giao dịch</h1>
        <a routerLink="/transactions/new" [queryParams]="accountId() ? { account: accountId() } : {}" class="btn btn-pri hidden md:inline-flex">
          <app-icon name="plus" [size]="16" /> Thêm giao dịch
        </a>
      </header>

      <div class="flex flex-col gap-3 md:flex-row">
        <label class="flex h-12 shrink-0 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-mute focus-within:border-brand md:h-11 md:flex-1">
          <app-icon name="search" [size]="20" />
          <input
            type="search"
            class="min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
            placeholder="Tìm nội dung, danh mục, số tiền…"
            aria-label="Tìm giao dịch"
            [value]="qInput()"
            (input)="onSearch($any($event.target).value)"
          />
        </label>
        <select class="field h-12 rounded-xl md:h-11 md:w-56" aria-label="Lọc theo nguồn tiền" (change)="pickAccount($any($event.target).value)">
          <option value="">Tất cả nguồn tiền</option>
          @for (a of accounts.value() ?? []; track a.id) {
            <option [value]="a.id" [selected]="a.id === accountId()">{{ a.name }}{{ a.archived ? ' (đã ẩn)' : '' }}</option>
          }
        </select>
      </div>

      <div class="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0" role="group" aria-label="Lọc loại giao dịch">
        @for (c of chips; track c.id) {
          <button type="button" class="chip" [class.chip-on]="filter() === c.id" [attr.aria-pressed]="filter() === c.id" (click)="filter.set(c.id)">{{ c.label }}</button>
        }
      </div>

      <div class="mt-4 flex flex-col gap-4">
        @if (error()) {
          <div class="card text-sm text-expense" role="alert">
            Không tải được giao dịch. <button type="button" class="font-semibold underline" (click)="load(true)">Thử lại</button>
          </div>
        }
        @for (d of days(); track d.key) {
          <section>
            <div class="flex justify-between px-1 pb-1.5 text-xs font-semibold text-mute">
              <span>{{ d.label }}</span>
              @if (d.hasStats) { <span class="tabular-nums">{{ signedMoney(d.net) }}</span> }
            </div>
            <div class="rounded-phone-card bg-surface px-4 md:rounded-card md:border md:border-line">
              @for (t of d.items; track t.id) {
                <div class="border-b border-soft last:border-b-0"><app-tx-item [tx]="t" stamp="time" /></div>
              }
            </div>
          </section>
        } @empty {
          @if (!loading() && !error()) {
            <div class="card text-center text-sm text-mute">
              @if (qInput() || filter() !== 'all' || accountId()) {
                Không có giao dịch nào khớp.
              } @else {
                Chưa có giao dịch. <a routerLink="/transactions/new" class="font-medium text-brand">Thêm giao dịch đầu tiên</a>
              }
            </div>
          }
        }
        @if (loading()) {
          <div class="h-32 animate-pulse rounded-card bg-line" aria-busy="true" aria-label="Đang tải"></div>
        } @else if (hasMore()) {
          <button type="button" class="btn self-center" (click)="load(false)">Xem thêm</button>
        }
      </div>
    </div>

    <a
      routerLink="/transactions/new"
      [queryParams]="accountId() ? { account: accountId() } : {}"
      aria-label="Thêm giao dịch"
      class="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-10 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_6px_16px_rgba(47,91,234,.35)] md:hidden"
    >
      <app-icon name="plus" [size]="28" />
    </a>
  `,
})
export class TransactionsPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  /** ?account=… from the URL, so "Xem giao dịch" on an account lands pre-filtered */
  readonly account = input<string>();
  protected readonly accountId = computed(() => Number(this.account()) || null);

  protected readonly chips: { id: TxFilter; label: string }[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'expense', label: 'Chi' },
    { id: 'income', label: 'Thu' },
    { id: 'excluded', label: 'Không tính' },
  ];
  protected readonly filter = signal<TxFilter>('all');
  protected readonly qInput = signal('');
  private readonly q = signal('');
  private searchTimer?: ReturnType<typeof setTimeout>;

  protected readonly accounts = resource({ loader: () => this.api.accounts() });
  protected readonly items = signal<Tx[]>([]);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  private requestNo = 0;

  protected readonly signedMoney = signedMoney;

  protected readonly days = computed(() => {
    const groups = new Map<string, Tx[]>();
    for (const t of this.items()) {
      const key = dayKey(t.occurredAt);
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }
    return [...groups].map(([key, items]) => {
      const counted = items.filter((t) => t.type !== 'transfer' && !t.excludeFromStats && t.status === 'confirmed');
      return {
        key,
        label: dayLabel(key),
        items,
        hasStats: counted.length > 0,
        net: counted.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.amount), 0),
      };
    });
  });

  constructor() {
    effect(() => {
      this.accountId();
      this.filter();
      this.q();
      untracked(() => this.load(true));
    });
  }

  protected onSearch(value: string): void {
    this.qInput.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.q.set(value.trim()), 300);
  }

  protected pickAccount(value: string): void {
    void this.router.navigate([], { queryParams: { account: value || null }, replaceUrl: true });
  }

  async load(reset: boolean): Promise<void> {
    const no = ++this.requestNo;
    this.loading.set(true);
    this.error.set(false);
    if (reset) this.items.set([]);
    try {
      const page = await this.api.transactions({
        accountId: this.accountId(),
        filter: this.filter(),
        q: this.q(),
        offset: reset ? 0 : this.items().length,
        limit: PAGE,
      });
      if (no !== this.requestNo) return; // a newer search started meanwhile
      this.items.update((cur) => (reset ? page.items : [...cur, ...page.items]));
      this.hasMore.set(page.hasMore);
    } catch {
      if (no === this.requestNo) this.error.set(true);
    } finally {
      if (no === this.requestNo) this.loading.set(false);
    }
  }
}
