import { Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PartiesService } from '../../core/services/parties.service';
import { QuizService } from '../../core/services/quiz.service';
import { TranslationService } from '../../core/services/translation.service';
import { ClassementComponent } from '../../shared/components/classement/classement.component';
import { Resultat } from '../../shared/models/quiz.model';

interface EtatNavigation {
  resultatId?: string;
  resultat?: Pick<Resultat, 'id'>;
}

@Component({
  selector: 'app-resultats',
  standalone: true,
  imports: [RouterLink, ClassementComponent],
  templateUrl: './resultats.component.html',
  styleUrl: './resultats.component.scss',
})
export class ResultatsComponent {
  private readonly auth = inject(AuthService);
  private readonly parties = inject(PartiesService);
  private readonly quizService = inject(QuizService);
  protected readonly traduction = inject(TranslationService);
  private readonly navigation = inject(Location).getState() as EtatNavigation | null;
  protected readonly erreursSeulement = signal(false);

  protected readonly resultat = computed(() => {
    const session = this.auth.session();
    if (session?.role !== 'etudiant') {
      return undefined;
    }

    const historique = this.parties.historique();
    const resultatId = this.navigation?.resultatId ?? this.navigation?.resultat?.id;
    return resultatId ? historique.find(partie => partie.id === resultatId) : historique[0];
  });

  protected readonly mode = computed(() => {
    const resultat = this.resultat();
    return resultat?.mode ?? (resultat && this.quizService.getQuizById(resultat.quizId)?.mode) ?? 'test';
  });

  protected readonly details = computed(() => {
    const resultat = this.resultat();
    if (!resultat) {
      return [];
    }

    const questions = this.quizService.getQuizById(resultat.quizId)?.questions;
    return resultat.details.map((detail, index) => {
      const question = questions?.find(item => item.id === detail.questionId);
      return {
        ...detail,
        numero: index + 1,
        enonce: detail.enonce ?? question?.enonce,
        texteChoisi: detail.texteChoisi ??
          question?.choix.find(choix => choix.id === detail.reponseSelectionneeId)?.texte,
        texteCorrect: detail.texteCorrect ??
          question?.choix.find(choix => choix.id === question.bonneReponseId)?.texte,
        explication: detail.explication?.trim() || question?.explication?.trim(),
      };
    });
  });

  protected readonly erreurs = computed(() => this.details().filter(detail => !detail.estCorrecte));
  protected readonly detailsAffiches = computed(() =>
    this.erreursSeulement() ? this.erreurs() : this.details()
  );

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
