import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { Question, Quiz } from '../../shared/models/quiz.model';

const STORAGE_KEY = 'quizmaster_quizzes_v1';
const CLE_EDITION = 'quizmaster_edition_v1';
const EDITION = 'evaluations-2026-2027-v2';
const JSON_URL = 'assets/quiz.json';

interface AncienneQuestion {
  id: string;
  enonce: string;
  options: string[];
  bonneReponseIndex: number;
}

type QuizStocke = Omit<Quiz, 'questions'> & { questions: (Question | AncienneQuestion)[] };

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private readonly http = inject(HttpClient);
  private requeteParDefaut?: Subscription;

  private readonly _quizzes = signal<Quiz[]>([]);
  private readonly _chargement = signal<boolean>(true);
  private readonly _erreur = signal<string | null>(null);

  readonly quizzes = this._quizzes.asReadonly();
  readonly chargement = this._chargement.asReadonly();
  readonly erreur = this._erreur.asReadonly();

  constructor() {
    this.initialiserQuizzes();
  }

  private initialiserQuizzes(): void {
    const sauvegardes = this.lireLocalStorage();

    if (sauvegardes && sauvegardes.length > 0) {
      this._quizzes.set(sauvegardes);
      this._chargement.set(false);
      if (this.editionActualisee()) {
        return;
      }
    }

    this.chargerQuizzesParDefaut('Impossible de charger les quiz initiaux.', true);
  }

  getQuizById(id: string): Quiz | undefined {
    return this._quizzes().find((q) => q.id === id);
  }

  ajouterQuiz(nouveauQuiz: Quiz): void {
    const miseAJour = [...this._quizzes(), nouveauQuiz];
    this._quizzes.set(miseAJour);
    this._erreur.set(null);
    this._chargement.set(false);
    this.ecrireLocalStorage(miseAJour);
  }

  reinitialiserQuizzesParDefaut(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // La réinitialisation reste utilisable dans la session.
    }
    this.chargerQuizzesParDefaut('Erreur lors de la réinitialisation des quiz.');
  }

  private chargerQuizzesParDefaut(messageErreur: string, conserverExistants = false): void {
    this.requeteParDefaut?.unsubscribe();
    const idsAvantDemande = new Set(this._quizzes().map(quiz => quiz.id));
    this._chargement.set(!conserverExistants || this._quizzes().length === 0);
    this._erreur.set(null);

    this.requeteParDefaut = this.http.get<Quiz[]>(JSON_URL).subscribe({
      next: (donnees) => {
        const parDefaut = Array.isArray(donnees) ? donnees : [];
        const idsParDefaut = new Set(parDefaut.map(quiz => quiz.id));
        const ajoutes = this._quizzes().filter(quiz => !idsParDefaut.has(quiz.id) &&
          (conserverExistants || !idsAvantDemande.has(quiz.id)));
        const liste = [...parDefaut, ...ajoutes];
        this._quizzes.set(liste);
        if (this.ecrireLocalStorage(liste)) {
          try {
            localStorage.setItem(CLE_EDITION, EDITION);
          } catch {
            // Une prochaine ouverture du catalogue réessaiera la mise à jour.
          }
        }
        this._chargement.set(false);
      },
      error: () => {
        this._erreur.set(this._quizzes().length ? null : messageErreur);
        this._chargement.set(false);
      }
    });
  }

  private editionActualisee(): boolean {
    try {
      return localStorage.getItem(CLE_EDITION) === EDITION;
    } catch {
      return false;
    }
  }

  private lireLocalStorage(): Quiz[] | null {
    try {
      const brut = localStorage.getItem(STORAGE_KEY);
      if (!brut) {
        return null;
      }
      const donnees: unknown = JSON.parse(brut);
      if (!Array.isArray(donnees)) {
        return null;
      }

      let migration = false;
      const quizNormalises = (donnees as QuizStocke[]).map(quiz => ({
        ...quiz,
        questions: quiz.questions.map(question => {
          if ('choix' in question) {
            return question;
          }

          migration = true;
          const choix = question.options.map((texte, index) => ({ id: `r-${index + 1}`, texte }));
          return {
            id: question.id,
            enonce: question.enonce,
            choix,
            bonneReponseId: choix[question.bonneReponseIndex]?.id ?? '',
          };
        }),
      }));

      if (migration) {
        this.ecrireLocalStorage(quizNormalises);
      }
      return quizNormalises;
    } catch {
      return null;
    }
  }

  private ecrireLocalStorage(liste: Quiz[]): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(liste));
      return true;
    } catch {
      return false;
    }
  }
}
