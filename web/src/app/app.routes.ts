import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth.guard';
import { Shell } from './layout/shell';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Đăng nhập · Sổ Tiền',
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'denied',
    title: 'Không có quyền · Sổ Tiền',
    loadComponent: () => import('./pages/denied/denied').then((m) => m.DeniedPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Tổng quan · Sổ Tiền',
        loadComponent: () => import('./pages/overview/overview').then((m) => m.OverviewPage),
      },
      {
        path: 'accounts',
        title: 'Nguồn tiền · Sổ Tiền',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
        data: { heading: 'Nguồn tiền', phase: 1 },
      },
      {
        path: 'transactions',
        title: 'Giao dịch · Sổ Tiền',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
        data: { heading: 'Giao dịch', phase: 1 },
      },
      {
        path: 'reports',
        title: 'Báo cáo · Sổ Tiền',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
        data: { heading: 'Báo cáo', phase: 3 },
      },
      {
        path: 'settings',
        title: 'Cài đặt · Sổ Tiền',
        loadComponent: () => import('./pages/settings/settings').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
