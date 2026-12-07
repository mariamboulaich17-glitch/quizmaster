import { Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PartiesService } from '../../core/services/parties.service';
import { QuizService } from '../../core/services/quiz.service';
import { TimerService } from '../../core/services/timer.service';
import { TranslationService } from '../../core/services/translation.service';
import { BarreProgressionComponent } from '../../shared/components/barre-progression/barre-progression.component';
import { ClassementComponent } from '../../shared/components/classement/classement.component';
import { ReponseUtilisateur, Resultat } from '../../shared/models/quiz.model';

const DUREE_PAR_DEFAUT = 20;

@Component({
  selector: 'app-passage-quiz',
  standalone: true,
  imports: [BarreProgressionComponent, ClassementComponent, RouterLink],
  providers: [TimerService],
  host: {
    '(window:blur)': 'quitterFenetre()',
    '(window:focus)': 'reprendreFenetre()',
    '(document:visibilitychange)': 'actualiserVisibilite()',
  },
  templateUrl: './passage-quiz.component.html',
  styleUrl: './passage-quiz.component.scss',
})
export class PassageQuizComponent {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly quizService = inject(QuizService);
  private readonly parties = inject(PartiesService);
  protected readonly traduction = inject(TranslationService);
  protected readonly timer = inject(TimerService);

  private readonly quizId = signal<string | null>(null);
  private readonly reponses = signal<ReponseUtilisateur[]>([]);
  private dureeUtilisee = 0;
  private termine = false;

  protected readonly chargement = this.quizService.chargement;
  protected readonly pseudoSaisi = signal('');
  protected readonly pseudo = signal('');
  protected readonly index = signal(0);
  protected readonly selection = signal<string | null>(null);
  protected readonly fenetreQuittee = signal(false);
  protected readonly passageAutomatique = signal(false);
  protected readonly quiz = computed(() => {
    const id = this.quizId();
    return id === null ? undefined : this.quizService.getQuizById(id);
  });
  protected readonly question = computed(() => this.quiz()?.questions[this.index()]);
  protected readonly reponse = computed(() => this.reponses()[this.index()]);
  protected readonly total = computed(() => this.quiz()?.questions.length ?? 0);
  protected readonly estDerniere = computed(() => this.index() === this.total() - 1);
  protected readonly score = computed(() => this.reponses().filter(reponse => reponse.estCorrecte).length);
  private readonly dureeParQuestion = computed(() => {
    const duree = this.quiz()?.dureeParQuestion;
    return duree && Number.isFinite(duree) && duree > 0 ? duree : DUREE_PAR_DEFAUT;
  });

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.timer.arreter();
      this.quizId.set(params.get('id'));
      this.pseudoSaisi.set('');
      this.pseudo.set('');
      this.index.set(0);
      this.selection.set(null);
      this.fenetreQuittee.set(false);
      this.passageAutomatique.set(false);
      this.reponses.set([]);
      this.dureeUtilisee = 0;
      this.termine = false;
    });
  }

  protected demarrer(event: SubmitEvent): void {
    event.preventDefault();
    const pseudo = this.pseudoSaisi().trim();
    if (!pseudo || pseudo.length > 24 || this.pseudo() || !this.total()) {
      return;
    }

    this.pseudo.set(pseudo);
    this.demarrerChrono();
  }

  protected choisir(id: string): void {
    if (!this.reponse()) {
      this.selection.set(id);
    }
  }

  protected valider(): void {
    const id = this.selection();
    if (id !== null) {
      this.enregistrerReponse(id);
    }
  }

  protected suivant(automatique = false): void {
    if (!this.reponse() || this.termine) {
      return;
    }
    if (this.estDerniere()) {
      this.terminer();
      return;
    }

    this.index.update(index => index + 1);
    this.selection.set(null);
    this.passageAutomatique.set(automatique);
    if (!this.fenetreQuittee()) {
      this.demarrerChrono();
    }
  }

  protected actualiserVisibilite(): void {
    if (this.document.hidden) {
      this.quitterFenetre();
    } else {
      this.reprendreFenetre();
    }
  }

  protected quitterFenetre(): void {
    // Un même départ peut déclencher à la fois blur et visibilitychange.
    if (this.fenetreQuittee() || !this.pseudo() || !this.question() || this.termine) {
      return;
    }

    this.fenetreQuittee.set(true);
    if (!this.reponse()) {
      this.enregistrerReponse(null);
    }
    this.suivant(true);
  }

  protected reprendreFenetre(): void {
    if (!this.fenetreQuittee() || this.document.hidden || !this.document.hasFocus() || this.termine) {
      return;
    }

    this.fenetreQuittee.set(false);
    this.demarrerChrono();
  }

  private demarrerChrono(): void {
    this.timer.demarrer(this.dureeParQuestion(), () => this.enregistrerReponse(null));
  }

  private enregistrerReponse(id: string | null): void {
    const question = this.question();
    if (!question || this.reponse() || this.termine) {
      return;
    }

    this.dureeUtilisee += Math.max(0, this.dureeParQuestion() - this.timer.tempsRestant());
    this.timer.arreter();

    const bonneReponse = question.choix.find(choix => choix.id === question.bonneReponseId);
    const reponseChoisie = question.choix.find(choix => choix.id === id);
    this.reponses.update(reponses => [...reponses, {
      questionId: question.id,
      reponseSelectionneeId: id,
      estCorrecte: id === question.bonneReponseId,
      enonce: question.enonce,
      texteChoisi: reponseChoisie?.texte ?? null,
      texteCorrect: bonneReponse?.texte,
    }]);
  }

  private terminer(): void {
    const quiz = this.quiz();
    if (this.termine || !quiz || this.reponses().length !== this.total()) {
      return;
    }

    this.termine = true;
    const resultat: Resultat = {
      id: globalThis.crypto?.randomUUID?.() ?? `partie-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      quizId: quiz.id,
      quizTitre: quiz.titre,
      pseudo: this.pseudo(),
      score: this.score(),
      total: this.total(),
      tauxReussite: Math.round(100 * this.score() / this.total()),
      date: new Date().toISOString(),
      dureeUtilisee: this.dureeUtilisee,
      details: this.reponses(),
    };
    this.parties.enregistrerPartie(resultat);
    void this.router.navigate(['/resultats'], { state: { resultat } });
  }
}
