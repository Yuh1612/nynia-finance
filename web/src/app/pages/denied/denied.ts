import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-denied-page',
  imports: [RouterLink],
  template: `
    <div class="pt-safe flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <div class="flex size-16 items-center justify-center rounded-full bg-expense-soft text-2xl font-bold text-expense" aria-hidden="true">!</div>
      <h1 class="text-xl font-bold">Tài khoản này không có quyền</h1>
      <p class="max-w-sm text-sm text-mute">
        Sổ Tiền chỉ dành cho một tài khoản Google. Nếu bạn là chủ app, hãy đăng nhập lại bằng đúng Gmail đã cấu hình
        trong <code class="rounded bg-soft px-1">ALLOWED_EMAIL</code>.
      </p>
      <a routerLink="/login" class="mt-2 flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white">Về trang đăng nhập</a>
    </div>
  `,
})
export class DeniedPage {}
