import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Api, messageErreur } from '../api';

@Component({
  selector: 'app-connexion-chauffeur',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Espace chauffeur</h1>
    <p class="gris">Compte créé par le gestionnaire de la station.</p>

    <form class="carte" [formGroup]="formulaire" (ngSubmit)="connecter()">
      <label for="telephone">Téléphone</label>
      <input id="telephone" type="tel" autocomplete="username" formControlName="telephone" placeholder="22 100 001" />
      <label for="mdp">Mot de passe</label>
      <input id="mdp" type="password" autocomplete="current-password" formControlName="motDePasse" />
      @if (erreur()) {
        <p class="erreur" role="alert">{{ erreur() }}</p>
      }
      <button type="submit" [disabled]="formulaire.invalid || envoi()">Se connecter</button>
    </form>
  `,
})
export class ConnexionChauffeur {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    telephone: ['', [Validators.required, Validators.minLength(8)]],
    motDePasse: ['', Validators.required],
  });

  protected async connecter(): Promise<void> {
    const { telephone, motDePasse } = this.formulaire.getRawValue();
    this.envoi.set(true);
    this.erreur.set(null);
    try {
      await this.api.connecterChauffeur(telephone, motDePasse);
      await this.router.navigate(['/chauffeur']);
    } catch (e) {
      this.erreur.set(messageErreur(e));
    } finally {
      this.envoi.set(false);
    }
  }
}
