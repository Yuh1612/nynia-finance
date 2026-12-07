import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { Icon, IconName } from './icon';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
  /** Shown in the phone tab bar (max 4 + settings lives in the header). */
  tab: boolean;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly nav: NavItem[] = [
    { path: '/', label: 'Tổng quan', icon: 'home', tab: true },
    { path: '/accounts', label: 'Nguồn tiền', icon: 'wallet', tab: true },
    { path: '/transactions', label: 'Giao dịch', icon: 'swap', tab: true },
    { path: '/reports', label: 'Báo cáo', icon: 'chart', tab: true },
    { path: '/settings', label: 'Cài đặt', icon: 'settings', tab: false },
  ];
  protected readonly tabs = this.nav.filter((n) => n.tab);

  protected initial(): string {
    const u = this.user();
    return (u?.name || u?.email || '?').trim().charAt(0).toUpperCase();
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
