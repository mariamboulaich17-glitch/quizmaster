import { Component, computed, inject, signal } from '@angular/core';
import { TranslationService } from '../../core/services/translation.service';
import { RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { RoleService } from '../../core/services/role.service';
import { CarteQuizComponent } from '../../shared/components/carte-quiz/carte-quiz.component';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [RouterLink, CarteQuizComponent],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss'
})
export class CatalogueComponent {
  readonly traduction = inject(TranslationService);
  private readonly quizService = inject(QuizService);

  readonly role = inject(RoleService);
  readonly typeSelectionne = signal<string>('Toutes');

  readonly recherche = signal<string>('');
  readonly categorieSelectionnee = signal<string>('Toutes');
  readonly difficulteSelectionnee = signal<string>('Toutes');

  readonly chargement = this.quizService.chargement;
  readonly erreur = this.quizService.erreur;

  readonly categories = computed(() => {
    const setCats = new Set(this.quizService.quizzes().map((q) => q.categorie));
    return ['Toutes', ...Array.from(setCats)];
  });

  readonly difficultes = ['Toutes', 'Facile', 'Moyen', 'Difficile'];

  readonly quizzesFiltres = computed(() => {
    const terme = this.recherche().trim().toLowerCase();
    const cat = this.categorieSelectionnee();
    const diff = this.difficulteSelectionnee();
    const type = this.typeSelectionne();

    return this.quizService.quizzes().filter((quiz) => {
      const matchTitre = !terme || quiz.titre.toLowerCase().includes(terme)
        || quiz.code.toLowerCase().includes(terme);
      const matchType = type === 'Toutes' || quiz.type === type;
      const matchCategorie = cat === 'Toutes' || quiz.categorie === cat;
      const matchDifficulte = diff === 'Toutes' || quiz.difficulte === diff;
      return matchTitre && matchType && matchCategorie && matchDifficulte;
    });
  });

  reinitialiserFiltres(): void {
    this.recherche.set('');
    this.typeSelectionne.set('Toutes');
    this.categorieSelectionnee.set('Toutes');
    this.difficulteSelectionnee.set('Toutes');
  }
}