import { Location } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PartiesService } from '../../core/services/parties.service';
import { QuizService } from '../../core/services/quiz.service';
import { TranslationService } from '../../core/services/translation.service';
import { Resultat } from '../../shared/models/quiz.model';

@Component({
  selector: 'app-resultats',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './resultats.component.html',
  styleUrl: './resultats.component.scss',
})
export class ResultatsComponent {
  private readonly parties = inject(PartiesService);
  private readonly quizService = inject(QuizService);
  protected readonly traduction = inject(TranslationService);
  private readonly navigation = inject(Location).getState() as { resultat?: Resultat } | null;

  protected readonly resultat = computed(() =>
    this.navigation?.resultat ?? this.parties.historique()[0],
  );

  protected readonly details = computed(() => {
    const resultat = this.resultat();
    if (!resultat) {
      return [];
    }

    const questions = this.quizService.getQuizById(resultat.quizId)?.questions;
    return resultat.details.map(detail => {
      const question = questions?.find(item => item.id === detail.questionId);
      return {
        ...detail,
        enonce: detail.enonce ?? question?.enonce,
        texteChoisi: detail.texteChoisi ??
          question?.choix.find(choix => choix.id === detail.reponseSelectionneeId)?.texte,
        texteCorrect: detail.texteCorrect ??
          question?.choix.find(choix => choix.id === question.bonneReponseId)?.texte,
      };
    });
  });

  protected readonly message = computed(() => {
    const taux = this.resultat()?.tauxReussite ?? 0;
    if (taux === 100) return 'RESULTS.PERFECT';
    if (taux >= 75) return 'RESULTS.EXCELLENT';
    if (taux >= 50) return 'RESULTS.GOOD';
    return 'RESULTS.RETRY';
  });

  protected formaterTemps(secondes: number): string {
    const total = Math.max(0, Math.floor(secondes));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
}
