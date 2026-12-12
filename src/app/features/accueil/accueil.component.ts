import { Component, computed, inject, signal } from '@angular/core';
import { TranslationService } from '../../core/services/translation.service';
import { RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { RoleService } from '../../core/services/role.service';


@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [RouterLink,],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss'
})
export class AccueilComponent {
  readonly traduction = inject(TranslationService);
  private readonly quizService = inject(QuizService);
  readonly role = inject(RoleService);

  readonly nombreQuizzes = computed(() => this.quizService.quizzes().length);
  readonly totalQuestions = computed(() =>
    this.quizService.quizzes().reduce((acc, quiz) => acc + quiz.questions.length, 0)
  );
  readonly categoriesCount = computed(() => {
    const categories = new Set(this.quizService.quizzes().map((q) => q.categorie));
    return categories.size;
  });

  private readonly position = signal(0);
  readonly reponse = signal<string | null>(null);

  /** Question d'essai affichée sur l'accueil (aucun score n'est enregistré). */
  readonly essai = computed(() => {
    const quizzes = this.quizService.quizzes().filter((quiz) => quiz.type === 'test' && quiz.questions.length > 0);
    if (!quizzes.length) {
      return null;
    }
    // Change de quiz à chaque fois, puis de question après un tour complet.
    const n = this.position();
    const quiz = quizzes[n % quizzes.length];
    const question = quiz.questions[Math.floor(n / quizzes.length) % quiz.questions.length];
    return { quiz: quiz.titre, question };
  });

  autreQuestion(): void {
    this.position.update((n) => n + 1);
    this.reponse.set(null);
  }
}
