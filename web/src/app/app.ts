import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header>
      <a routerLink="/" class="marque">Blasa</a>
      <span>بلاصة</span>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    header {
      display: flex; justify-content: space-between; align-items: center;
      background: var(--rouge); color: #fff; padding: 12px 16px;
    }
    .marque { color: #fff; font-weight: 700; font-size: 1.2rem; text-decoration: none; }
  `,
})
export class App {}
