import { Component, computed, inject, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Api, apiErrors } from '../../core/api';
import { Category, CategoryKind } from '../../core/models';
import { Icon } from '../../layout/icon';

interface Draft {
  id: number | null;
  name: string;
  kind: CategoryKind;
  icon: string;
  keywords: string;
}

@Component({
  selector: 'app-categories-page',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/settings" class="inline-flex min-h-11 items-center gap-1 text-[15px] text-brand"><app-icon name="back" [size]="18" /> Cài đặt</a>
      <header class="mb-4 flex items-center justify-between gap-3">
        <h1 class="text-2xl font-bold tracking-tight md:text-[28px]">Danh mục</h1>
        @if (!draft()) {
          <button type="button" class="btn btn-pri rounded-full md:rounded-lg" (click)="startNew()"><app-icon name="plus" [size]="16" /> Thêm</button>
        }
      </header>

      @if (draft(); as d) {
        <form (ngSubmit)="save()" class="mb-5 flex flex-col gap-4 rounded-phone-card bg-surface p-4 md:card" novalidate>
          <h2 class="font-semibold">{{ d.id ? 'Sửa danh mục' : 'Danh mục mới' }}</h2>
          @if (errors()['_']; as msg) {
            <div class="rounded-lg bg-expense-soft px-3 py-2 text-sm text-expense" role="alert">{{ msg }}</div>
          }
          <div class="grid grid-cols-[72px_minmax(0,1fr)] gap-3">
            <div>
              <label for="icon" class="field-label">Biểu tượng</label>
              <input id="icon" name="icon" class="field text-center" [(ngModel)]="d.icon" maxlength="16" placeholder="🙂" />
            </div>
            <div>
              <label for="cname" class="field-label">Tên</label>
              <input id="cname" name="name" class="field" [(ngModel)]="d.name" maxlength="60" placeholder="VD: Thú cưng" [attr.aria-invalid]="!!errors()['name'] || null" />
              @if (errors()['name']; as e) { <p class="field-error">{{ e }}</p> }
            </div>
          </div>
          <fieldset>
            <legend class="field-label">Loại</legend>
            <div class="flex gap-2">
              <button type="button" class="chip" [class.chip-on]="d.kind === 'expense'" [attr.aria-pressed]="d.kind === 'expense'" (click)="d.kind = 'expense'">Chi</button>
              <button type="button" class="chip" [class.chip-on]="d.kind === 'income'" [attr.aria-pressed]="d.kind === 'income'" (click)="d.kind = 'income'">Thu</button>
            </div>
          </fieldset>
          <div>
            <label for="kw" class="field-label">Từ khoá nhận diện (cách nhau bởi dấu phẩy)</label>
            <input id="kw" name="keywords" class="field" [(ngModel)]="d.keywords" maxlength="500" placeholder="VD: petmart, thu y" />
            <p class="mt-1 text-xs text-mute">Dùng ở giai đoạn 2: thông báo ngân hàng có chứa từ khoá thì tự gợi ý danh mục này. Viết không dấu.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="submit" class="btn btn-pri" [disabled]="saving()">{{ saving() ? 'Đang lưu…' : 'Lưu' }}</button>
            <button type="button" class="btn" (click)="cancel()">Huỷ</button>
            @if (d.id) {
              <button type="button" class="btn btn-danger ml-auto" (click)="remove(d.id)"><app-icon name="trash" [size]="16" /> Xoá</button>
            }
          </div>
        </form>
      }

      @if (categories.value(); as list) {
        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          @for (g of groups(); track g.kind) {
            <section>
              <div class="grp-title"><span>{{ g.label }}</span><span>{{ g.items.length }}</span></div>
              <div class="rounded-phone-card bg-surface px-4 md:rounded-card md:border md:border-line">
                @for (c of g.items; track c.id) {
                  <button type="button" class="flex min-h-12 w-full items-center gap-3 border-b border-soft py-2 text-left last:border-b-0" (click)="edit(c)">
                    <span class="flex size-9 items-center justify-center rounded-[10px] bg-soft text-lg" aria-hidden="true">{{ c.icon || '•' }}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-sm font-medium">{{ c.name }}</span>
                      <span class="block truncate text-xs text-mute">{{ c.txCount }} giao dịch{{ c.keywords ? ' · ' + c.keywords : '' }}</span>
                    </span>
                    <span class="text-mute" aria-hidden="true">›</span>
                  </button>
                }
              </div>
            </section>
          }
        </div>
      } @else if (categories.error()) {
        <div class="card text-sm text-expense" role="alert">Không tải được danh mục.</div>
      } @else {
        <div class="h-48 animate-pulse rounded-card bg-line" aria-busy="true" aria-label="Đang tải"></div>
      }
    </div>
  `,
})
export class CategoriesPage {
  private readonly api = inject(Api);

  protected readonly categories = resource({ loader: () => this.api.categories() });
  protected readonly draft = signal<Draft | null>(null);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});

  protected readonly groups = computed(() => {
    const list = this.categories.value() ?? [];
    return [
      { kind: 'expense', label: 'Chi', items: list.filter((c) => c.kind === 'expense') },
      { kind: 'income', label: 'Thu', items: list.filter((c) => c.kind === 'income') },
    ];
  });

  protected startNew(): void {
    this.errors.set({});
    this.draft.set({ id: null, name: '', kind: 'expense', icon: '', keywords: '' });
    window.scrollTo({ top: 0 });
  }

  protected edit(c: Category): void {
    this.errors.set({});
    this.draft.set({ id: c.id, name: c.name, kind: c.kind, icon: c.icon ?? '', keywords: c.keywords ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected cancel(): void {
    this.draft.set(null);
  }

  protected async save(): Promise<void> {
    const d = this.draft();
    if (!d || this.saving()) return;
    if (!d.name.trim()) {
      this.errors.set({ name: 'Nhập tên danh mục.' });
      return;
    }
    const input = { name: d.name.trim(), kind: d.kind, icon: d.icon.trim() || null, keywords: d.keywords.trim() || null };
    this.saving.set(true);
    try {
      if (d.id) await this.api.updateCategory(d.id, input);
      else await this.api.createCategory(input);
      this.draft.set(null);
      this.categories.reload();
    } catch (e) {
      this.errors.set(apiErrors(e));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(id: number): Promise<void> {
    const c = this.categories.value()?.find((x) => x.id === id);
    const extra = c?.txCount ? ` ${c.txCount} giao dịch đang dùng sẽ thành "Chưa phân loại".` : '';
    if (!confirm(`Xoá danh mục "${c?.name}"?${extra}`)) return;
    try {
      await this.api.deleteCategory(id);
      this.draft.set(null);
      this.categories.reload();
    } catch (e) {
      this.errors.set(apiErrors(e));
    }
  }
}
