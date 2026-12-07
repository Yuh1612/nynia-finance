import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { ThemePref, ThemeService } from '../../core/theme.service';

@Component({
  selector: 'app-settings-page',
  imports: [RouterLink],
  template: `
    <h1 class="mb-6 text-2xl font-bold tracking-tight md:text-[28px]">Cài đặt</h1>

    <div class="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-mute">Tài khoản</div>
    <section class="rounded-phone-card bg-surface px-4">
      <div class="flex items-center gap-3 border-b border-soft py-3">
        @if (user()?.picture; as pic) {
          <img [src]="pic" alt="" class="size-10 rounded-full" referrerpolicy="no-referrer" />
        }
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium">{{ user()?.name }}</div>
          <div class="truncate text-xs text-mute">{{ user()?.email }}</div>
        </div>
      </div>
      <button type="button" (click)="logout()" class="flex min-h-12 w-full items-center text-sm font-medium text-expense">Đăng xuất</button>
    </section>

    <div class="mt-6 px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-mute">Giao diện</div>
    <section class="rounded-phone-card bg-surface p-4">
      <div class="grid grid-cols-3 gap-[3px] rounded-[10px] bg-soft p-[3px]" role="radiogroup" aria-label="Chế độ sáng tối">
        @for (o of themeOptions; track o.value) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="theme.pref() === o.value"
            class="h-9 rounded-lg text-[13px] text-ink-2"
            [class]="theme.pref() === o.value ? 'bg-surface font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,.12)]' : ''"
            (click)="theme.set(o.value)"
          >
            {{ o.label }}
          </button>
        }
      </div>
      <p class="mt-2 text-xs text-mute">"Theo máy" tự đổi sáng/tối theo cài đặt của iPhone hoặc máy tính.</p>
    </section>

    <div class="mt-6 px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-mute">Dữ liệu</div>
    <section class="rounded-phone-card bg-surface px-4">
      <a routerLink="/accounts" class="flex min-h-14 items-center gap-3 border-b border-soft py-3">
        <span class="flex-1 text-sm">Nguồn tiền<small class="block text-xs text-mute">Ngân hàng, ví, quỹ, chứng khoán, tiền mặt</small></span>
        <span class="text-mute" aria-hidden="true">›</span>
      </a>
      <a routerLink="/settings/categories" class="flex min-h-14 items-center gap-3 py-3">
        <span class="flex-1 text-sm">Danh mục<small class="block text-xs text-mute">Thêm, sửa, xoá danh mục thu/chi</small></span>
        <span class="text-mute" aria-hidden="true">›</span>
      </a>
    </section>

    <p class="mt-6 text-sm text-mute">Webhook &amp; Token, cảnh báo và Face ID sẽ được thêm vào đây ở các giai đoạn sau.</p>
  `,
})
export class SettingsPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = this.auth.user;
  protected readonly theme = inject(ThemeService);
  protected readonly themeOptions: { value: ThemePref; label: string }[] = [
    { value: 'system', label: 'Theo máy' },
    { value: 'light', label: 'Sáng' },
    { value: 'dark', label: 'Tối' },
  ];

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
