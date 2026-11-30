import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, messageErreur, SituationChauffeur } from '../api';
import { formatDinars } from '../format';

@Component({
  selector: 'app-espace-chauffeur',
  imports: [RouterLink],
  template: `
    @if (situation(); as s) {
      <h1>{{ s.ligne }}</h1>
      <p class="gris">{{ s.nom }} · louage {{ s.louage }}</p>

      @if (s.depart; as d) {
        <div class="carte">
          <span class="statut">{{ d.statut === 'COMPLET' ? 'Complet' : 'En chargement' }}</span>
          <p><b>{{ d.capacite - d.placesLibres }} / {{ d.capacite }}</b> places occupées</p>
          <div class="places" aria-hidden="true">
            @for (p of cases(d.capacite, d.placesLibres); track $index) {
              <span [class.libre]="p"></span>
            }
          </div>
          <p class="gris">Départ n° {{ d.id }} · {{ prix(d.tarifMillimes) }} la place</p>
          <a class="bouton second" [routerLink]="['/departs', d.id]">Page de réservation du départ</a>
        </div>
        <button type="button" class="second" (click)="charger()">Actualiser</button>
      } @else {
        <div class="carte">
          @if (s.positionDansLaFile === 1) {
            <p>Votre louage est en tête du tour de rôle.</p>
          } @else if (s.positionDansLaFile) {
            <p>Votre louage est en position {{ s.positionDansLaFile }} dans la file.</p>
          } @else {
            <p>Votre louage n'est pas dans la file du tour de rôle.</p>
          }
          <button type="button" (click)="ouvrir()" [disabled]="envoi()">Ouvrir un départ</button>
        </div>
      }
      <button type="button" class="second" (click)="deconnecter()">Se déconnecter</button>
    }
    @if (erreur()) {
      <p class="erreur" role="alert">{{ erreur() }}</p>
    }
  `,
})
export class EspaceChauffeur implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly situation = signal<SituationChauffeur | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly envoi = signal(false);
  protected readonly prix = formatDinars;

  ngOnInit(): void {
    if (!this.api.jetonChauffeur) {
      void this.router.navigate(['/chauffeur/connexion']);
      return;
    }
    void this.charger();
  }

  protected async charger(): Promise<void> {
    try {
      this.situation.set(await this.api.situation());
      this.erreur.set(null);
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 401) {
        this.deconnecter();
        return;
      }
      this.erreur.set(messageErreur(e));
    }
  }

  protected async ouvrir(): Promise<void> {
    this.envoi.set(true);
    this.erreur.set(null);
    try {
      await this.api.ouvrirDepart();
      await this.charger();
    } catch (e) {
      this.erreur.set(messageErreur(e));
    } finally {
      this.envoi.set(false);
    }
  }

  protected deconnecter(): void {
    this.api.deconnecterChauffeur();
    void this.router.navigate(['/chauffeur/connexion']);
  }

  /** true pour une place libre, false pour une place occupée. */
  protected cases(capacite: number, libres: number): boolean[] {
    return Array.from({ length: capacite }, (_, i) => i >= capacite - libres);
  }
}
