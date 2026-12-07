import { Injectable, effect, signal } from '@angular/core';

export type ThemePref = 'system' | 'light' | 'dark';

const KEY = 'theme';
const BAR_LIGHT = '#f4f5f7';
const BAR_DARK = '#0f1115';

/** Light / dark / follow the device. The first paint is handled by the inline script in index.html. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media.matches);

  readonly pref = signal<ThemePref>(read());

  constructor() {
    this.media.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const pref = this.pref();
      const dark = pref === 'dark' || (pref === 'system' && this.systemDark());
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? BAR_DARK : BAR_LIGHT);
    });
  }

  set(pref: ThemePref): void {
    this.pref.set(pref);
    if (pref === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  }
}

function read(): ThemePref {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}
