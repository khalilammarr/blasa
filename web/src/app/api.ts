import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Depart {
  id: number;
  ligne: string;
  louage: string;
  capacite: number;
  placesLibres: number;
  statut: 'EN_CHARGEMENT' | 'COMPLET' | 'PARTI';
  rangDansLeTour: number;
  tarifMillimes: number;
}

export interface SituationChauffeur {
  nom: string;
  louage: string;
  ligne: string;
  positionDansLaFile: number | null;
  depart: Depart | null;
}

export interface ReservationCreee {
  reservationId: number;
  departId: number;
  nbPlaces: number;
  montantMillimes: number;
  expireA: string;
  placesLibres: number;
}

const CLE_CHAUFFEUR = 'blasa.jeton.chauffeur';

/** Message lisible à partir d'une erreur de l'API. */
export function messageErreur(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return 'Pas de connexion au serveur. Réessayez.';
    }
    const message: unknown = e.error?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    if (typeof message === 'string') {
      return message;
    }
  }
  return 'Une erreur est survenue.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  get jetonChauffeur(): string | null {
    return sessionStorage.getItem(CLE_CHAUFFEUR);
  }

  async connecterChauffeur(telephone: string, motDePasse: string): Promise<void> {
    const r = await firstValueFrom(
      this.http.post<{ jeton: string }>('/api/auth/chauffeurs/connexion', { telephone, motDePasse }),
    );
    sessionStorage.setItem(CLE_CHAUFFEUR, r.jeton);
  }

  deconnecterChauffeur(): void {
    sessionStorage.removeItem(CLE_CHAUFFEUR);
  }

  situation(): Promise<SituationChauffeur> {
    return firstValueFrom(
      this.http.get<SituationChauffeur>('/api/chauffeurs/moi', { headers: this.entetes(this.jetonChauffeur) }),
    );
  }

  ouvrirDepart(): Promise<Depart> {
    return firstValueFrom(
      this.http.post<Depart>('/api/departs', {}, { headers: this.entetes(this.jetonChauffeur) }),
    );
  }

  depart(id: number): Promise<Depart> {
    return firstValueFrom(this.http.get<Depart>(`/api/departs/${id}`));
  }

  async reserver(departId: number, telephone: string, nbPlaces: number): Promise<ReservationCreee> {
    const session = await firstValueFrom(
      this.http.post<{ jeton: string }>('/api/auth/voyageurs/session', { telephone }),
    );
    return firstValueFrom(
      this.http.post<ReservationCreee>(
        `/api/departs/${departId}/reservations`,
        { nbPlaces },
        { headers: this.entetes(session.jeton) },
      ),
    );
  }

  private entetes(jeton: string | null): HttpHeaders {
    return new HttpHeaders(jeton ? { Authorization: `Bearer ${jeton}` } : {});
  }
}
