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
        loadComponent: () => import('./pages/accounts/accounts').then((m) => m.AccountsPage),
      },
      {
        path: 'accounts/new',
        title: 'Thêm nguồn tiền · Sổ Tiền',
        loadComponent: () => import('./pages/accounts/account-form').then((m) => m.AccountFormPage),
      },
      {
        path: 'accounts/:id',
        title: 'Nguồn tiền · Sổ Tiền',
        loadComponent: () => import('./pages/accounts/account-form').then((m) => m.AccountFormPage),
      },
      {
        path: 'transactions',
        title: 'Giao dịch · Sổ Tiền',
        loadComponent: () => import('./pages/transactions/transactions').then((m) => m.TransactionsPage),
      },
      {
        path: 'transactions/new',
        title: 'Thêm giao dịch · Sổ Tiền',
        loadComponent: () => import('./pages/transactions/tx-form').then((m) => m.TxFormPage),
      },
      {
        path: 'transactions/:id',
        title: 'Giao dịch · Sổ Tiền',
        loadComponent: () => import('./pages/transactions/tx-form').then((m) => m.TxFormPage),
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
      {
        path: 'settings/categories',
        title: 'Danh mục · Sổ Tiền',
        loadComponent: () => import('./pages/categories/categories').then((m) => m.CategoriesPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
