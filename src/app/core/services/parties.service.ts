import { Injectable, signal } from '@angular/core';
import {
  EntreeClassement,
  ReponseUtilisateur,
  Resultat
} from '../../shared/models/quiz.model';

const CLE_HISTORIQUE = 'quizmaster_historique_v1';
const CLE_CLASSEMENT = 'quizmaster_classement_v1';
const TAILLE_HISTORIQUE = 10;
const TAILLE_CLASSEMENT = 5;

interface PerformanceEnregistree extends EntreeClassement {
  partieId: string;
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return valeur !== null && typeof valeur === 'object';
}

function estDate(valeur: unknown): valeur is string {
  return typeof valeur === 'string' && Number.isFinite(Date.parse(valeur));
}

function scoreValide(score: unknown, total: unknown): boolean {
  return typeof score === 'number' && typeof total === 'number' &&
    Number.isInteger(score) && Number.isInteger(total) && total > 0 &&
    score >= 0 && score <= total;
}

function estReponse(valeur: unknown): valeur is ReponseUtilisateur {
  return estObjet(valeur) && typeof valeur['questionId'] === 'string' &&
    (valeur['reponseSelectionneeId'] === null || typeof valeur['reponseSelectionneeId'] === 'string') &&
    typeof valeur['estCorrecte'] === 'boolean';
}

function estResultat(valeur: unknown): valeur is Resultat {
  return estObjet(valeur) && typeof valeur['id'] === 'string' &&
    typeof valeur['quizId'] === 'string' && typeof valeur['quizTitre'] === 'string' &&
    (valeur['pseudo'] === undefined || typeof valeur['pseudo'] === 'string') &&
    scoreValide(valeur['score'], valeur['total']) && estDate(valeur['date']) &&
    typeof valeur['tauxReussite'] === 'number' && Number.isFinite(valeur['tauxReussite']) &&
    Array.isArray(valeur['details']) && valeur['details'].every(estReponse);
}

function estPerformance(valeur: unknown): valeur is PerformanceEnregistree {
  return estObjet(valeur) && typeof valeur['partieId'] === 'string' &&
    typeof valeur['quizId'] === 'string' && typeof valeur['pseudo'] === 'string' &&
    valeur['pseudo'].trim().length > 0 && scoreValide(valeur['score'], valeur['total']) &&
    estDate(valeur['date']);
}

function lireListe<T>(cle: string, valide: (valeur: unknown) => valeur is T): T[] {
  try {
    const brut = localStorage.getItem(cle);
    const valeur: unknown = brut === null ? null : JSON.parse(brut);
    return Array.isArray(valeur) ? valeur.filter(valide) : [];
  } catch {
    return [];
  }
}

function ecrireListe<T>(cle: string, liste: T[]): void {
  try {
    localStorage.setItem(cle, JSON.stringify(liste));
  } catch {
    // Les données de la session restent accessibles en mémoire.
  }
}

function dernieresParties(parties: Resultat[]): Resultat[] {
  return parties
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, TAILLE_HISTORIQUE);
}

function meilleuresPerformances(performances: PerformanceEnregistree[]): PerformanceEnregistree[] {
  const compteParQuiz = new Map<string, number>();
  return performances
    .sort((a, b) => b.score - a.score || Date.parse(a.date) - Date.parse(b.date) ||
      a.partieId.localeCompare(b.partieId))
    .filter(({ quizId }) => {
      const nombre = compteParQuiz.get(quizId) ?? 0;
      if (nombre >= TAILLE_CLASSEMENT) {
        return false;
      }
      compteParQuiz.set(quizId, nombre + 1);
      return true;
    });
}

@Injectable({ providedIn: 'root' })
export class PartiesService {
  private readonly parties = signal(dernieresParties(lireListe(CLE_HISTORIQUE, estResultat)));
  private readonly performances = signal(meilleuresPerformances(lireListe(CLE_CLASSEMENT, estPerformance)));

  readonly historique = this.parties.asReadonly();

  enregistrerPartie(resultat: Resultat): void {
    const historique = this.parties();
    const classement = this.performances();
    if (!estResultat(resultat) || historique.some((partie) => partie.id === resultat.id) ||
        classement.some((performance) => performance.partieId === resultat.id)) {
      return;
    }

    const nouvellesParties = dernieresParties([resultat, ...historique]);
    this.parties.set(nouvellesParties);
    ecrireListe(CLE_HISTORIQUE, nouvellesParties);

    const pseudo = resultat.pseudo?.trim();
    if (pseudo) {
      const nouveauClassement = meilleuresPerformances([
        ...classement,
        {
          partieId: resultat.id,
          quizId: resultat.quizId,
          pseudo,
          score: resultat.score,
          total: resultat.total,
          date: resultat.date
        }
      ]);
      this.performances.set(nouveauClassement);
      ecrireListe(CLE_CLASSEMENT, nouveauClassement);
    }
  }

  effacerHistorique(): void {
    this.parties.set([]);
    ecrireListe(CLE_HISTORIQUE, []);
  }

  classementPour(quizId: string): EntreeClassement[] {
    return this.performances().filter((performance) => performance.quizId === quizId);
  }
}
