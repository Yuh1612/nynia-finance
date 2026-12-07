import { Component, input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <h1 class="mb-6 text-2xl font-bold tracking-tight md:text-[28px]">{{ heading() }}</h1>
    <div class="card border-dashed text-center">
      <p class="text-sm text-mute">Màn hình này sẽ có ở giai đoạn {{ phase() }}.</p>
    </div>
  `,
})
export class PlaceholderPage {
  readonly heading = input('');
  readonly phase = input(1);
}
