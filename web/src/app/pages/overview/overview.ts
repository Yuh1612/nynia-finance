import { Component, computed, inject } from '@angular/core';

import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-overview-page',
  template: `
    <header class="mb-6">
      <p class="text-[13px] text-mute">{{ greeting() }}{{ firstName() ? ', ' + firstName() : '' }}</p>
      <h1 class="text-2xl font-bold tracking-tight md:text-[28px]">Tổng quan</h1>
    </header>

    <section class="rounded-[20px] bg-ink p-5 text-white md:rounded-card">
      <div class="text-[13px] text-[#c7cbd3]">Tổng tài sản</div>
      <div class="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">— ₫</div>
      <div class="mt-1 text-[13px] text-[#c7cbd3]">Thêm nguồn tiền ở giai đoạn 1 để thấy số liệu</div>
    </section>

    <div class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      @for (k of kpis; track k.label) {
        <div class="rounded-phone-card bg-white p-4 md:card">
          <div class="text-xs text-mute md:text-[13px]">{{ k.label }}</div>
          <div class="mt-1 text-lg font-bold text-mute">—</div>
        </div>
      }
    </div>

    <section class="card mt-4 border-dashed">
      <h2 class="font-semibold">Giai đoạn 0 đã chạy</h2>
      <ul class="mt-2 list-inside list-disc space-y-1 text-sm text-ink-2">
        <li>Đăng nhập Google, chỉ cho đúng 1 email</li>
        <li>Cài lên iPhone dạng app (PWA)</li>
        <li>Deploy tự động qua GitHub Actions</li>
      </ul>
      <p class="mt-3 text-sm text-mute">Giai đoạn 1 sẽ thêm nguồn tiền, giao dịch tay và số liệu cho trang này.</p>
    </section>
  `,
})
export class OverviewPage {
  private readonly auth = inject(AuthService);

  protected readonly kpis = [{ label: 'Thu tháng này' }, { label: 'Chi tháng này' }, { label: 'Tiết kiệm' }, { label: 'Lãi/lỗ đầu tư' }];
  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ').at(-1) ?? '');
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  });
}
