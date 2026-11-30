import { Routes } from '@angular/router';
import { Accueil } from './pages/accueil';
import { ConnexionChauffeur } from './pages/connexion-chauffeur';
import { EspaceChauffeur } from './pages/espace-chauffeur';
import { Reservation } from './pages/reservation';

export const routes: Routes = [
  { path: '', component: Accueil, title: 'Blasa' },
  { path: 'chauffeur/connexion', component: ConnexionChauffeur, title: 'Connexion chauffeur · Blasa' },
  { path: 'chauffeur', component: EspaceChauffeur, title: 'Mon louage · Blasa' },
  { path: 'departs/:id', component: Reservation, title: 'Réserver · Blasa' },
  { path: '**', redirectTo: '' },
];
