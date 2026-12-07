import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

/** Returns a function that goes back inside the app, or to `fallback` when the page was opened directly. */
export function injectBack(fallback: string): () => void {
  const router = inject(Router);
  const location = inject(Location);
  return () => {
    if (router.lastSuccessfulNavigation()?.previousNavigation) location.back();
    else void router.navigateByUrl(fallback);
  };
}
