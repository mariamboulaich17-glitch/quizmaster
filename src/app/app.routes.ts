import { Routes } from '@angular/router';
import { reserverAuRole } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/accueil/accueil.component').then(m => m.AccueilComponent),
  },
  {
    path: 'catalogue',
    loadComponent: () => import('./features/catalogue/catalogue.component').then(m => m.CatalogueComponent),
  },
  {
    path: 'creer-quiz',
    canActivate: [reserverAuRole('professeur')],
    loadComponent: () => import('./features/creer-quiz/creer-quiz.component').then(m => m.CreerQuizComponent),
  },
  {
    path: 'quiz/:id',
    canActivate: [reserverAuRole('etudiant')],
    data: { masquerNavigation: true },
    loadComponent: () => import('./features/passage-quiz/passage-quiz.component').then(m => m.PassageQuizComponent),
  },
  {
    path: 'resultats',
    canActivate: [reserverAuRole('etudiant')],
    loadComponent: () => import('./features/resultats/resultats.component').then(m => m.ResultatsComponent),
  },
  {
    path: 'historique',
    canActivate: [reserverAuRole('etudiant')],
    loadComponent: () => import('./features/historique/historique.component').then(m => m.HistoriqueComponent),
  },
  {
    path: 'connexion/etudiant',
    data: { role: 'etudiant' },
    loadComponent: () => import('./features/connexion/connexion.component').then(m => m.ConnexionComponent),
  },
  {
    path: 'connexion/professeur',
    data: { role: 'professeur' },
    loadComponent: () => import('./features/connexion/connexion.component').then(m => m.ConnexionComponent),
  },
  {
    path: 'professeur',
    canActivate: [reserverAuRole('professeur')],
    loadComponent: () => import('./features/espace-professeur/espace-professeur.component').then(m => m.EspaceProfesseurComponent),
  },
  { path: '**', redirectTo: '' },
];
