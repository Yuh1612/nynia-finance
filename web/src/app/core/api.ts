import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Account, AccountInput, Category, CategoryInput, Overview, Tx, TxFilter, TxInput, TxPage } from './models';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  overview(month?: string) {
    return this.get<Overview>('/api/overview', month ? { month } : {});
  }

  accounts() {
    return this.get<Account[]>('/api/accounts');
  }
  account(id: number) {
    return this.get<Account>(`/api/accounts/${id}`);
  }
  createAccount(input: AccountInput) {
    return firstValueFrom(this.http.post<Account>('/api/accounts', input));
  }
  updateAccount(id: number, input: Partial<AccountInput>) {
    return firstValueFrom(this.http.put<Account>(`/api/accounts/${id}`, input));
  }
  deleteAccount(id: number) {
    return firstValueFrom(this.http.delete<void>(`/api/accounts/${id}`));
  }

  categories() {
    return this.get<Category[]>('/api/categories');
  }
  createCategory(input: CategoryInput) {
    return firstValueFrom(this.http.post<Category>('/api/categories', input));
  }
  updateCategory(id: number, input: CategoryInput) {
    return firstValueFrom(this.http.put<Category>(`/api/categories/${id}`, input));
  }
  deleteCategory(id: number) {
    return firstValueFrom(this.http.delete<void>(`/api/categories/${id}`));
  }

  transactions(query: { accountId?: number | null; filter?: TxFilter; q?: string; offset?: number; limit?: number }) {
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') params[k] = String(v);
    }
    return this.get<TxPage>('/api/transactions', params);
  }
  transaction(id: number) {
    return this.get<Tx>(`/api/transactions/${id}`);
  }
  createTransaction(input: TxInput) {
    return firstValueFrom(this.http.post<Tx>('/api/transactions', input));
  }
  updateTransaction(id: number, input: TxInput) {
    return firstValueFrom(this.http.put<Tx>(`/api/transactions/${id}`, input));
  }
  deleteTransaction(id: number) {
    return firstValueFrom(this.http.delete<void>(`/api/transactions/${id}`));
  }

  private get<T>(url: string, params: Record<string, string> = {}) {
    return firstValueFrom(this.http.get<T>(url, { params: new HttpParams({ fromObject: params }) }));
  }
}

/** Field errors from a 400 ValidationProblem, or a single message under "_" for anything else. */
export function apiErrors(e: unknown): Record<string, string> {
  if (e instanceof HttpErrorResponse) {
    const body = e.error;
    if (e.status === 400 && body?.errors) {
      return Object.fromEntries(Object.entries(body.errors as Record<string, string[]>).map(([k, v]) => [k, v[0]]));
    }
    if (body?.message) return { _: body.message };
    if (e.status === 0) return { _: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.' };
    if (e.status === 401) return { _: 'Phiên đăng nhập đã hết. Tải lại trang để đăng nhập lại.' };
  }
  return { _: 'Có lỗi xảy ra, thử lại nhé.' };
}
