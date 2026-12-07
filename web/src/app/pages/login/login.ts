import { Component, computed, inject, input } from '@angular/core';

import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-page',
  template: `
    <div class="pt-safe flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink px-6 text-center text-white">
      <img src="icons/icon-192x192.png" alt="" class="size-20 rounded-[22px]" />
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Sổ Tiền</h1>
        <p class="mt-2 text-sm text-[#c7cbd3]">Quản lý tài chính cá nhân</p>
      </div>
      @if (error()) {
        <p role="alert" class="max-w-xs rounded-lg bg-[#3b1d1a] px-4 py-3 text-sm text-[#fecaca]">
          Đăng nhập không thành công. Thử lại nhé.
        </p>
      }
      <a
        [href]="loginHref()"
        class="flex h-12 items-center gap-3 rounded-full bg-white px-6 text-[15px] font-semibold text-ink shadow-sm hover:bg-[#f3f4f6]"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
          <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
        </svg>
        Đăng nhập bằng Google
      </a>
      <p class="max-w-xs text-xs text-[#9ca3af]">Chỉ tài khoản Google của chủ app mới vào được.</p>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);

  readonly returnUrl = input<string>('/');
  readonly error = input<string>();

  protected readonly loginHref = computed(() => this.auth.loginUrl(this.returnUrl() || '/'));
}
