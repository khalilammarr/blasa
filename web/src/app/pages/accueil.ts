import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-accueil',
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Réservez votre place en louage</h1>
    <p class="gris">Ligne pilote Tunis → Sousse, depuis la station Moncef Bey.</p>

    <form class="carte" (ngSubmit)="ouvrir()">
      <label for="depart">Numéro du départ</label>
      <input id="depart" name="depart" inputmode="numeric" [(ngModel)]="numero" required />
      <button type="submit" [disabled]="!numeroValide()">Voir le départ</button>
    </form>

    <a class="bouton second" routerLink="/chauffeur">Espace chauffeur</a>
  `,
})
export class Accueil {
  private readonly router = inject(Router);
  protected readonly numero = signal('');
  protected readonly numeroValide = () => /^\d+$/.test(this.numero().trim());

  protected ouvrir(): void {
    if (this.numeroValide()) {
      void this.router.navigate(['/departs', this.numero().trim()]);
    }
  }
}
