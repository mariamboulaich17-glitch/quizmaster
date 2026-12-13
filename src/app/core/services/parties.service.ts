import { computed, inject, Injectable, signal } from '@angular/core';
import {
  EntreeClassement,
  ReponseUtilisateur,
  Resultat
} from '../../shared/models/quiz.model';
import { AuthService } from './auth.service';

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
    (valeur['etudiantId'] === undefined ||
      (typeof valeur['etudiantId'] === 'string' && valeur['etudiantId'].trim().length > 0)) &&
    (valeur['mode'] === undefined || valeur['mode'] === 'test' || valeur['mode'] === 'examen') &&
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
  const compteParEtudiant = new Map<string | undefined, number>();
  return parties
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .filter(({ etudiantId }) => {
      const nombre = compteParEtudiant.get(etudiantId) ?? 0;
      if (nombre >= TAILLE_HISTORIQUE) {
        return false;
      }
      compteParEtudiant.set(etudiantId, nombre + 1);
      return true;
    });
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
  private readonly auth = inject(AuthService);
  private readonly parties = signal(dernieresParties(lireListe(CLE_HISTORIQUE, estResultat)));
  private readonly performances = signal(meilleuresPerformances(lireListe(CLE_CLASSEMENT, estPerformance)));

  // Les anciennes parties sans compte sont regroupées sous undefined. Les autres rôles n'ont pas d'historique.
  private readonly proprietaire = computed(() => {
    const session = this.auth.session();
    if (!session) {
      return undefined;
    }
    return session.role === 'etudiant' ? session.id : null;
  });

  readonly historique = computed(() => {
    const etudiantId = this.proprietaire();
    return etudiantId === null ? [] : this.parties().filter((partie) => partie.etudiantId === etudiantId);
  });

  enregistrerPartie(resultat: Resultat): void {
    const etudiantId = this.proprietaire();
    const historique = this.parties();
    const classement = this.performances();
    if (etudiantId === null || !estResultat(resultat) ||
        (resultat.etudiantId !== undefined && resultat.etudiantId !== etudiantId) ||
        historique.some((partie) => partie.id === resultat.id) ||
        classement.some((performance) => performance.partieId === resultat.id)) {
      return;
    }

    const partie = etudiantId === undefined ? resultat : { ...resultat, etudiantId };
    const nouvellesParties = dernieresParties([partie, ...historique]);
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
    const etudiantId = this.proprietaire();
    if (etudiantId === null) {
      return;
    }

    const historiqueRestant = this.parties().filter((partie) => partie.etudiantId !== etudiantId);
    this.parties.set(historiqueRestant);
    ecrireListe(CLE_HISTORIQUE, historiqueRestant);
  }

  classementPour(quizId: string): EntreeClassement[] {
    return this.performances().filter((performance) => performance.quizId === quizId);
  }
}
