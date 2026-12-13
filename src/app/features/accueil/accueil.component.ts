import { Component, computed, inject } from '@angular/core';
import { TranslationService } from '../../core/services/translation.service';
import { RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { AuthService } from '../../core/services/auth.service';


@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [RouterLink,],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss'
})
export class AccueilComponent {
  readonly traduction = inject(TranslationService);
  protected readonly session = inject(AuthService).session;
  private readonly quizService = inject(QuizService);

  readonly nombreQuizzes = computed(() => this.quizService.quizzes().length);
  readonly totalQuestions = computed(() =>
    this.quizService.quizzes().reduce((acc, quiz) => acc + quiz.questions.length, 0)
  );
  readonly categoriesCount = computed(() => {
    const categories = new Set(this.quizService.quizzes().map((q) => q.categorie));
    return categories.size;
  });
}
