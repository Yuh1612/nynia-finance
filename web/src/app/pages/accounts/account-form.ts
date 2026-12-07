import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Api, apiErrors } from '../../core/api';
import { injectBack } from '../../core/back';
import { fromLocalInput, money, toLocalInput } from '../../core/format';
import { ACCOUNT_TYPES, Account, AccountType } from '../../core/models';
import { MoneyInput } from '../../ui/money-input';

@Component({
  selector: 'app-account-form-page',
  imports: [FormsModule, RouterLink, MoneyInput],
  template: `
    <form (ngSubmit)="save()" class="mx-auto flex max-w-xl flex-col gap-4" novalidate>
      <div class="flex items-center justify-between">
        <button type="button" class="min-h-11 text-[15px] text-brand" (click)="back()">Huỷ</button>
        <h1 class="text-base font-semibold md:text-xl">{{ id() ? 'Sửa nguồn tiền' : 'Thêm nguồn tiền' }}</h1>
        <button type="submit" class="min-h-11 text-[15px] font-semibold text-brand disabled:opacity-40" [disabled]="saving()">Lưu</button>
      </div>

      @if (loadError()) {
        <div class="card text-sm text-expense" role="alert">{{ loadError() }}</div>
      } @else {
        @if (errors()['_']; as msg) {
          <div class="rounded-lg bg-expense-soft px-4 py-3 text-sm text-expense" role="alert">{{ msg }}</div>
        }

        @if (existing(); as a) {
          <div class="flex items-baseline justify-between rounded-phone-card bg-surface px-4 py-3">
            <span class="text-sm text-mute">Số dư hiện tại</span>
            <span class="text-lg font-bold tabular-nums">{{ money(a.balance) }}</span>
          </div>
        }

        <section class="flex flex-col gap-4 rounded-phone-card bg-surface p-4">
          <div>
            <label for="name" class="field-label">Tên</label>
            <input id="name" name="name" class="field" [(ngModel)]="name" maxlength="100" placeholder="VD: VPBank, MoMo, Tiền mặt" autocomplete="off" [attr.aria-invalid]="!!errors()['name'] || null" />
            @if (errors()['name']; as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <fieldset>
            <legend class="field-label">Loại</legend>
            <div class="flex flex-wrap gap-2">
              @for (t of types; track t.value) {
                <button type="button" class="chip" [class.chip-on]="type() === t.value" [attr.aria-pressed]="type() === t.value" (click)="type.set(t.value)">{{ t.label }}</button>
              }
            </div>
            @if (errors()['type']; as e) { <p class="field-error">{{ e }}</p> }
          </fieldset>

          <div>
            <label for="opening" class="field-label">Số dư ban đầu (₫)</label>
            <app-money-input inputId="opening" [(value)]="opening" [allowNegative]="true" [zeros]="true" [invalid]="!!errors()['openingBalance']" />
            <p class="mt-1 text-xs text-mute">Số dư thật trong app ngân hàng/ví tại thời điểm bên dưới. Có thể âm (thẻ tín dụng, đang nợ).</p>
            @if (errors()['openingBalance']; as e) { <p class="field-error">{{ e }}</p> }
          </div>

          <div>
            <label for="openingAt" class="field-label">Tính từ thời điểm</label>
            <input id="openingAt" name="openingAt" type="datetime-local" class="field" [(ngModel)]="openingAt" required />
            <p class="mt-1 text-xs text-mute">Giao dịch trước thời điểm này vẫn hiện trong danh sách và báo cáo, nhưng không cộng/trừ vào số dư (vì số dư ban đầu đã gồm chúng).</p>
          </div>
        </section>

        @if (existing(); as a) {
          <section class="rounded-phone-card bg-surface px-4">
            <label class="flex min-h-14 items-center gap-3 border-b border-soft py-3">
              <span class="flex-1 text-sm">
                Ẩn nguồn tiền này
                <small class="block text-xs text-mute">Không hiện trong danh sách và ô chọn, nhưng số dư vẫn tính vào tổng</small>
              </span>
              <input type="checkbox" name="archived" class="peer sr-only" [(ngModel)]="archived" />
              <span aria-hidden="true" class="relative h-6 w-10 shrink-0 rounded-full bg-edge transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 after:absolute after:top-[3px] after:left-[3px] after:size-[18px] after:rounded-full after:bg-surface after:transition peer-checked:after:translate-x-4"></span>
            </label>
            <a [routerLink]="['/transactions']" [queryParams]="{ account: a.id }" class="flex min-h-12 items-center justify-between text-sm">
              Xem {{ a.txCount }} giao dịch <span class="text-mute" aria-hidden="true">›</span>
            </a>
          </section>

          @if (a.txCount === 0) {
            <button type="button" class="btn btn-danger h-11" (click)="remove()">Xoá nguồn tiền</button>
          } @else {
            <p class="px-1 text-xs text-mute">Nguồn tiền đã có giao dịch nên không xoá được; hãy ẩn nó nếu không dùng nữa.</p>
          }
        }

        <button type="submit" class="btn btn-pri h-11 md:hidden" [disabled]="saving()">{{ saving() ? 'Đang lưu…' : 'Lưu' }}</button>
      }
    </form>
  `,
})
export class AccountFormPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly back = injectBack('/accounts');

  /** Route param; empty on /accounts/new */
  readonly id = input<string>();

  protected readonly types = ACCOUNT_TYPES;
  protected readonly money = money;

  protected readonly existing = signal<Account | null>(null);
  protected readonly name = signal('');
  protected readonly type = signal<AccountType>('bank');
  protected readonly opening = signal<number | null>(null);
  protected readonly openingAt = signal(toLocalInput(new Date()));
  protected readonly archived = signal(false);

  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly loadError = signal('');
  private readonly numericId = computed(() => Number(this.id()) || 0);

  constructor() {
    effect(async () => {
      const id = this.numericId();
      if (!id) return;
      try {
        const a = await this.api.account(id);
        this.existing.set(a);
        this.name.set(a.name);
        this.type.set(a.type);
        this.opening.set(a.openingBalance);
        this.openingAt.set(toLocalInput(a.openingAt));
        this.archived.set(a.archived);
      } catch {
        this.loadError.set('Không tìm thấy nguồn tiền này.');
      }
    });
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    const errors: Record<string, string> = {};
    if (!this.name().trim()) errors['name'] = 'Nhập tên nguồn tiền.';
    if (!this.openingAt()) errors['_'] = 'Chọn thời điểm bắt đầu tính số dư.';
    this.errors.set(errors);
    if (Object.keys(errors).length) return;

    const input = {
      name: this.name().trim(),
      type: this.type(),
      openingBalance: this.opening() ?? 0,
      openingAt: fromLocalInput(this.openingAt()),
      archived: this.archived(),
    };
    this.saving.set(true);
    try {
      const id = this.numericId();
      if (id) await this.api.updateAccount(id, input);
      else await this.api.createAccount(input);
      this.back();
    } catch (e) {
      this.errors.set(apiErrors(e));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const a = this.existing();
    if (!a || !confirm(`Xoá nguồn tiền "${a.name}"?`)) return;
    try {
      await this.api.deleteAccount(a.id);
      await this.router.navigateByUrl('/accounts');
    } catch (e) {
      this.errors.set(apiErrors(e));
    }
  }
}
