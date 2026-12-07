import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-settings-page',
  imports: [RouterLink],
  template: `
    <h1 class="mb-6 text-2xl font-bold tracking-tight md:text-[28px]">Cài đặt</h1>

    <div class="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-mute">Tài khoản</div>
    <section class="rounded-phone-card bg-white px-4">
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

    <div class="mt-6 px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-mute">Dữ liệu</div>
    <section class="rounded-phone-card bg-white px-4">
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

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
