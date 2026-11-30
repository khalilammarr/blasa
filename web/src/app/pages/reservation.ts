import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, Depart, messageErreur } from '../api';
import { formatCompteARebours, formatDinars } from '../format';

const DUREE_TENUE_S = 5 * 60;
const PLACES_MAX = 4;

interface Tenue {
  reservationId: number;
  nbPlaces: number;
  montantMillimes: number;
}

@Component({
  selector: 'app-reservation',
  imports: [FormsModule],
  template: `
    @if (depart(); as d) {
      <h1>{{ d.ligne }}</h1>
      <p class="gris">Louage {{ d.louage }} · {{ prix(d.tarifMillimes) }} la place</p>

      @if (tenue(); as t) {
        <div class="carte">
          <span class="statut">Places tenues</span>
          <p>{{ t.nbPlaces }} place{{ t.nbPlaces > 1 ? 's' : '' }} · {{ prix(t.montantMillimes) }}</p>
          @if (restant() > 0) {
            <div class="compteur" aria-live="polite">
              Vos places sont gardées encore <b>{{ compteARebours() }}</b>
            </div>
          } @else {
            <p class="erreur">Le délai est écoulé : les places ont été remises en vente.</p>
            <button type="button" (click)="recommencer()">Réserver de nouveau</button>
          }
        </div>
      } @else if (d.statut === 'EN_CHARGEMENT' && d.placesLibres > 0) {
        <form class="carte" (ngSubmit)="reserver(d)">
          <p><b>{{ d.placesLibres }} / {{ d.capacite }}</b> places libres</p>
          <label for="nb">Nombre de places</label>
          <input id="nb" name="nb" type="number" min="1" [max]="maxPlaces()" [(ngModel)]="nbPlaces" required />
          <label for="tel">Votre téléphone (pour l'alerte de départ)</label>
          <input id="tel" name="tel" type="tel" autocomplete="tel" [(ngModel)]="telephone" required placeholder="98 765 432" />
          <p class="gris">Total : {{ prix(nbPlaces() * d.tarifMillimes) }}</p>
          <button type="submit" [disabled]="envoi() || nbPlaces() < 1 || nbPlaces() > maxPlaces()">Réserver</button>
        </form>
      } @else {
        <p class="carte">Ce départ est complet ou déjà parti.</p>
      }
    }
    @if (erreur()) {
      <p class="erreur" role="alert">{{ erreur() }}</p>
    }
  `,
})
export class Reservation implements OnInit {
  /** Paramètre de route :id. */
  readonly id = input.required<string>();

  private readonly api = inject(Api);
  protected readonly depart = signal<Depart | null>(null);
  protected readonly tenue = signal<Tenue | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly envoi = signal(false);
  protected readonly nbPlaces = signal(1);
  protected readonly telephone = signal('');
  protected readonly restant = signal(DUREE_TENUE_S);
  protected readonly compteARebours = computed(() => formatCompteARebours(this.restant()));
  protected readonly maxPlaces = computed(() => Math.min(PLACES_MAX, this.depart()?.placesLibres ?? 0));
  protected readonly prix = formatDinars;
  private minuterie?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.minuterie));
  }

  ngOnInit(): void {
    const tenue = sessionStorage.getItem(this.cleTenue());
    if (tenue) {
      this.tenue.set(JSON.parse(tenue) as Tenue);
      this.demarrerCompteARebours();
    }
    void this.charger();
  }

  protected async reserver(d: Depart): Promise<void> {
    this.envoi.set(true);
    this.erreur.set(null);
    try {
      const r = await this.api.reserver(d.id, this.telephone(), this.nbPlaces());
      const tenue: Tenue = {
        reservationId: r.reservationId,
        nbPlaces: r.nbPlaces,
        montantMillimes: r.montantMillimes,
      };
      sessionStorage.setItem(this.cleTenue(), JSON.stringify(tenue));
      this.tenue.set(tenue);
      this.demarrerCompteARebours();
    } catch (e) {
      this.erreur.set(messageErreur(e));
      await this.charger();
    } finally {
      this.envoi.set(false);
    }
  }

  protected async recommencer(): Promise<void> {
    sessionStorage.removeItem(this.cleTenue());
    this.tenue.set(null);
    clearInterval(this.minuterie);
    await this.charger();
  }

  private async charger(): Promise<void> {
    try {
      this.depart.set(await this.api.depart(Number(this.id())));
    } catch (e) {
      this.erreur.set(messageErreur(e));
    }
  }

  // TODO BUG2 (Sprint 2) : après un rechargement de la page, le compte à rebours repart de 05:00.
  // Il doit être calculé à partir de l'heure d'expiration (expireA) renvoyée par le serveur.
  private demarrerCompteARebours(): void {
    clearInterval(this.minuterie);
    this.restant.set(DUREE_TENUE_S);
    this.minuterie = setInterval(() => {
      this.restant.update((s) => s - 1);
      if (this.restant() <= 0) {
        clearInterval(this.minuterie);
      }
    }, 1000);
  }

  private cleTenue(): string {
    return `blasa.tenue.${this.id()}`;
  }
}
