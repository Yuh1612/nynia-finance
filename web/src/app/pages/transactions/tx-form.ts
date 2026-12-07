import { Component, computed, effect, inject, input, resource, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Api, apiErrors } from '../../core/api';
import { injectBack } from '../../core/back';
import { fromLocalInput, toLocalInput, vnd } from '../../core/format';
import { Tx, TxType } from '../../core/models';
import { MoneyInput } from '../../ui/money-input';

@Component({
  selector: 'app-tx-form-page',
  imports: [FormsModule, RouterLink, MoneyInput],
  templateUrl: './tx-form.html',
})
export class TxFormPage {
  private readonly api = inject(Api);
  protected readonly back = injectBack('/transactions');

  /** Route param; empty on /transactions/new */
  readonly id = input<string>();
  /** ?account=… preselects the source on new transactions */
  readonly account = input<string>();

  protected readonly types: { value: TxType; label: string }[] = [
    { value: 'expense', label: 'Chi' },
    { value: 'income', label: 'Thu' },
    { value: 'transfer', label: 'Chuyển' },
  ];

  protected readonly accounts = resource({ loader: () => this.api.accounts() });
  protected readonly categories = resource({ loader: () => this.api.categories() });

  protected readonly existing = signal<Tx | null>(null);
  protected readonly type = signal<TxType>('expense');
  protected readonly amount = signal<number | null>(null);
  protected readonly description = signal('');
  protected readonly accountId = signal<number | null>(null);
  protected readonly toAccountId = signal<number | null>(null);
  protected readonly categoryId = signal<number | null>(null);
  protected readonly occurredAt = signal(toLocalInput(new Date()));
  protected readonly note = signal('');
  protected readonly exclude = signal(false);

  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly loadError = signal('');

  private readonly numericId = computed(() => Number(this.id()) || 0);
  protected readonly isEdit = computed(() => this.numericId() > 0);

  /** Hidden accounts stay selectable only if this transaction already uses them */
  protected readonly accountOptions = computed(() =>
    (this.accounts.value() ?? []).filter((a) => !a.archived || a.id === this.accountId() || a.id === this.toAccountId()),
  );
  protected readonly categoryOptions = computed(() => {
    const kind = this.type() === 'income' ? 'income' : 'expense';
    return (this.categories.value() ?? []).filter((c) => c.kind === kind || c.id === this.categoryId());
  });

  protected readonly amountPreview = computed(() => {
    const a = this.amount() ?? 0;
    const sign = this.type() === 'expense' ? '−' : this.type() === 'income' ? '+' : '';
    return `${sign}${vnd(a)} ₫`;
  });

  constructor() {
    effect(async () => {
      const id = this.numericId();
      if (!id) return;
      try {
        const t = await this.api.transaction(id);
        this.existing.set(t);
        this.type.set(t.type);
        this.amount.set(t.amount || null);
        this.description.set(t.description);
        this.accountId.set(t.accountId);
        this.toAccountId.set(t.toAccountId);
        this.categoryId.set(t.categoryId);
        this.occurredAt.set(toLocalInput(t.occurredAt));
        this.note.set(t.note ?? '');
        this.exclude.set(t.excludeFromStats);
      } catch {
        this.loadError.set('Không tìm thấy giao dịch này.');
      }
    });

    // New transaction: preselect ?account=… or the first account once the list arrives
    effect(() => {
      const list = this.accounts.value();
      if (!list?.length || this.isEdit()) return;
      untracked(() => {
        if (this.accountId()) return;
        const wanted = Number(this.account());
        const first = list.find((a) => a.id === wanted) ?? list.find((a) => !a.archived);
        this.accountId.set(first?.id ?? null);
      });
    });
  }

  protected setType(t: TxType): void {
    const wasIncome = this.type() === 'income';
    this.type.set(t);
    // A category of the other kind would be hidden from the list, so drop it
    if ((t === 'income') !== wasIncome) this.categoryId.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    const errors: Record<string, string> = {};
    if (!this.amount() || this.amount()! <= 0) errors['amount'] = 'Nhập số tiền lớn hơn 0.';
    if (!this.accountId()) errors['accountId'] = 'Chọn nguồn tiền.';
    if (this.type() === 'transfer') {
      if (!this.toAccountId()) errors['toAccountId'] = 'Chọn nguồn tiền nhận.';
      else if (this.toAccountId() === this.accountId()) errors['toAccountId'] = 'Nguồn đi và nguồn đến phải khác nhau.';
    }
    if (!this.occurredAt()) errors['occurredAt'] = 'Chọn thời gian.';
    this.errors.set(errors);
    if (Object.keys(errors).length) return;

    const isTransfer = this.type() === 'transfer';
    const input = {
      type: this.type(),
      amount: this.amount()!,
      accountId: this.accountId()!,
      toAccountId: isTransfer ? this.toAccountId() : null,
      categoryId: isTransfer ? null : this.categoryId(),
      description: this.description().trim(),
      occurredAt: fromLocalInput(this.occurredAt()),
      note: this.note().trim() || null,
      excludeFromStats: isTransfer || this.exclude(),
    };

    this.saving.set(true);
    try {
      if (this.isEdit()) await this.api.updateTransaction(this.numericId(), input);
      else await this.api.createTransaction(input);
      this.back();
    } catch (e) {
      this.errors.set(apiErrors(e));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const t = this.existing();
    const what = t?.type === 'transfer' ? 'giao dịch chuyển này (cả 2 phía)' : 'giao dịch này';
    if (!t || !confirm(`Xoá ${what}?`)) return;
    try {
      await this.api.deleteTransaction(t.id);
      this.back();
    } catch (e) {
      this.errors.set(apiErrors(e));
    }
  }
}
