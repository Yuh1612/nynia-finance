import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Me {
  email: string;
  name: string;
  picture: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private loading: Promise<Me | null> | null = null;

  readonly user = signal<Me | null>(null);

  /** Loads the session once; later calls reuse the same result. */
  ensureLoaded(): Promise<Me | null> {
    this.loading ??= this.fetchMe();
    return this.loading;
  }

  loginUrl(returnUrl = '/'): string {
    return `/api/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`;
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/logout', null));
    this.user.set(null);
    this.loading = null;
  }

  private async fetchMe(): Promise<Me | null> {
    try {
      const me = await firstValueFrom(this.http.get<Me>('/api/me'));
      this.user.set(me);
      return me;
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 401) {
        this.user.set(null);
        return null;
      }
      this.loading = null;
      throw e;
    }
  }
}
