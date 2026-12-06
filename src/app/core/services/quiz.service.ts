import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Quiz } from '../../shared/models/quiz.model';

const STORAGE_KEY = 'quizmaster_quizzes_v1';
const JSON_URL = 'assets/quiz.json';

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private readonly http = inject(HttpClient);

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
      return;
    }

    this.http.get<Quiz[]>(JSON_URL).subscribe({
      next: (donnees) => {
        const liste = Array.isArray(donnees) ? donnees : [];
        this._quizzes.set(liste);
        this.ecrireLocalStorage(liste);
        this._chargement.set(false);
      },
      error: () => {
        this._erreur.set('Impossible de charger les quiz initiaux.');
        this._chargement.set(false);
      }
    });
  }

  getQuizById(id: string): Quiz | undefined {
    return this._quizzes().find((q) => q.id === id);
  }

  ajouterQuiz(nouveauQuiz: Quiz): void {
    const miseAJour = [...this._quizzes(), nouveauQuiz];
    this._quizzes.set(miseAJour);
    this.ecrireLocalStorage(miseAJour);
  }

  reinitialiserQuizzesParDefaut(): void {
    localStorage.removeItem(STORAGE_KEY);
    this._chargement.set(true);
    this._erreur.set(null);

    this.http.get<Quiz[]>(JSON_URL).subscribe({
      next: (donnees) => {
        const liste = Array.isArray(donnees) ? donnees : [];
        this._quizzes.set(liste);
        this.ecrireLocalStorage(liste);
        this._chargement.set(false);
      },
      error: () => {
        this._erreur.set('Erreur lors de la réinitialisation des quiz.');
        this._chargement.set(false);
      }
    });
  }

  private lireLocalStorage(): Quiz[] | null {
    try {
      const brut = localStorage.getItem(STORAGE_KEY);
      if (!brut) {
        return null;
      }
      const parsed = JSON.parse(brut);
      return Array.isArray(parsed) ? (parsed as Quiz[]) : null;
    } catch {
      return null;
    }
  }

  private ecrireLocalStorage(liste: Quiz[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(liste));
    } catch {
      // Ignore les erreurs d'accès au stockage si indisponible
    }
  }
}