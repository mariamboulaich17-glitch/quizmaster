import { Routes } from '@angular/router';
import { AccueilComponent } from './features/accueil/accueil.component';
import { CatalogueComponent } from './features/catalogue/catalogue.component';
import { CreerQuizComponent } from './features/creer-quiz/creer-quiz.component';

export const routes: Routes = [
  { path: '', component: AccueilComponent },
  { path: 'catalogue', component: CatalogueComponent },
  { path: 'creer-quiz', component: CreerQuizComponent },
  { path: '**', redirectTo: '' }
];