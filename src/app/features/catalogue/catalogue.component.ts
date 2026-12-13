import { Component, computed, inject, signal } from '@angular/core';
import { TranslationService } from '../../core/services/translation.service';
import { RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { AuthService } from '../../core/services/auth.service';
import { CarteQuizComponent } from '../../shared/components/carte-quiz/carte-quiz.component';
import { ModeEvaluation } from '../../shared/models/quiz.model';

const MODES_EVALUATION: readonly ModeEvaluation[] = ['test', 'examen'];

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [RouterLink, CarteQuizComponent],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss'
})
export class CatalogueComponent {
  readonly traduction = inject(TranslationService);
  protected readonly session = inject(AuthService).session;
  private readonly quizService = inject(QuizService);

  readonly recherche = signal<string>('');
  readonly categorieSelectionnee = signal<string>('Toutes');
  readonly difficulteSelectionnee = signal<string>('Toutes');
  protected readonly modeSelectionne = signal<ModeEvaluation | null>(null);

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
    const mode = this.modeSelectionne();

    return this.quizService.quizzes().filter((quiz) => {
      const matchTitre = !terme || quiz.titre.toLowerCase().includes(terme);
      const matchCategorie = cat === 'Toutes' || quiz.categorie === cat;
      const matchDifficulte = diff === 'Toutes' || quiz.difficulte === diff;
      const matchMode = mode === null || (quiz.mode ?? 'test') === mode;
      return matchTitre && matchCategorie && matchDifficulte && matchMode;
    });
  });

  protected readonly groupes = computed(() => {
    const quizzes = this.quizzesFiltres();
    return MODES_EVALUATION.map(mode => ({
      mode,
      quizzes: quizzes.filter(quiz => (quiz.mode ?? 'test') === mode),
    })).filter(groupe => groupe.quizzes.length > 0);
  });

  reinitialiserFiltres(): void {
    this.recherche.set('');
    this.categorieSelectionnee.set('Toutes');
    this.difficulteSelectionnee.set('Toutes');
    this.modeSelectionne.set(null);
  }
}
