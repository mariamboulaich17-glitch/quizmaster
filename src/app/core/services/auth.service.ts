import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export const ANNEE_UNIVERSITAIRE = '2026-2027';

const CLE_INSCRIPTIONS = 'quizmaster_inscriptions_v1';
const CLE_SESSION = 'quizmaster_connexion_v1';
const EMAIL_PROFESSEUR_DEMO = 'professeur@quizmaster.example';
const MOT_DE_PASSE_PROFESSEUR_DEMO = 'QuizMaster-2027!';
const EMAIL_ETUDIANT_DEMO = 'etu.demo@quizmaster.example';
const APOGEE_ETUDIANT_DEMO = '26000123';
const INSCRIPTIONS_DEMO: readonly InscriptionEtudiant[] = [
  { nom: 'Étudiant Démo', email: EMAIL_ETUDIANT_DEMO, apogee: APOGEE_ETUDIANT_DEMO, annee: ANNEE_UNIVERSITAIRE },
];

export interface InscriptionEtudiant {
  nom: string;
  email: string;
  apogee: string;
  annee: string;
}

export type Session =
  | (InscriptionEtudiant & { role: 'etudiant'; id: string })
  | { role: 'professeur'; email: string };

function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normaliserApogee(apogee: string): string {
  return apogee.trim().replace(/[٠-٩۰-۹]/g, chiffre => String(chiffre.charCodeAt(0) & 0xf));
}

export function apogeeEstValide(apogee: string): boolean {
  return /^(?:24|25|26)\d{6}$/.test(normaliserApogee(apogee));
}

function inscriptionValide(valeur: unknown): valeur is InscriptionEtudiant {
  if (valeur === null || typeof valeur !== 'object') {
    return false;
  }

  const { nom, email, apogee, annee } = valeur as Partial<InscriptionEtudiant>;
  const periode = typeof annee === 'string' ? /^(\d{4})-(\d{4})$/.exec(annee) : null;
  return typeof nom === 'string' && nom.trim().length > 0 &&
    typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    typeof apogee === 'string' && /^\d+$/.test(apogee) &&
    periode !== null && Number(periode[2]) === Number(periode[1]) + 1;
}

// Comptes de démonstration pour la version Angular sans serveur.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly document = inject(DOCUMENT);
  private readonly liste = signal(this.lireInscriptions());
  private readonly connexion = signal<Session | null>(this.lireSession());

  readonly inscriptions = this.liste.asReadonly();
  readonly session = this.connexion.asReadonly();

  connecterEtudiant(email: string, apogee: string): boolean {
    const inscription = this.trouverEtudiant(normaliserEmail(email), normaliserApogee(apogee));
    if (!inscription) {
      return false;
    }

    this.ouvrirSession(this.sessionEtudiant(inscription));
    return true;
  }

  connecterProfesseur(email: string, motDePasse: string): boolean {
    if (normaliserEmail(email) !== EMAIL_PROFESSEUR_DEMO || motDePasse !== MOT_DE_PASSE_PROFESSEUR_DEMO) {
      return false;
    }

    this.ouvrirSession({ role: 'professeur', email: EMAIL_PROFESSEUR_DEMO });
    return true;
  }

  deconnecter(): void {
    this.ouvrirSession(null);
  }

  inscrireEtudiant(inscription: InscriptionEtudiant): 'ok' | 'invalid' | 'existing' {
    const entree = {
      nom: inscription.nom.trim(),
      email: normaliserEmail(inscription.email),
      apogee: normaliserApogee(inscription.apogee),
      annee: inscription.annee.trim().replace(/[–—]/g, '-'),
    };
    if (this.session()?.role !== 'professeur' || !inscriptionValide(entree) || !apogeeEstValide(entree.apogee)) {
      return 'invalid';
    }
    if (this.liste().some(item => item.annee === entree.annee &&
      (item.apogee === entree.apogee || item.email === entree.email))) {
      return 'existing';
    }

    this.liste.update(inscriptions => [...inscriptions, entree]);
    try {
      this.document.defaultView?.localStorage.setItem(CLE_INSCRIPTIONS, JSON.stringify(this.liste()));
    } catch {
      // La liste reste disponible pour la session courante.
    }
    return 'ok';
  }

  private trouverEtudiant(email: string, apogee: string): InscriptionEtudiant | undefined {
    if (!apogeeEstValide(apogee)) {
      return undefined;
    }
    return this.liste().find(item => item.annee === ANNEE_UNIVERSITAIRE &&
      item.email === email && item.apogee === apogee);
  }

  private sessionEtudiant(inscription: InscriptionEtudiant): Session {
    return { ...inscription, role: 'etudiant', id: `${inscription.annee}:${inscription.apogee}` };
  }

  private lireInscriptions(): InscriptionEtudiant[] {
    try {
      const brut = this.document.defaultView?.localStorage.getItem(CLE_INSCRIPTIONS);
      const inscriptions: unknown = brut ? JSON.parse(brut) : null;
      if (Array.isArray(inscriptions)) {
        const liste = inscriptions.filter(inscriptionValide);
        const nouveauCompteDemoExiste = liste.some(item => item.annee === ANNEE_UNIVERSITAIRE &&
          (item.email === EMAIL_ETUDIANT_DEMO && item.apogee !== '27000123' ||
            item.apogee === APOGEE_ETUDIANT_DEMO));
        return liste.map(item => !nouveauCompteDemoExiste && item.email === EMAIL_ETUDIANT_DEMO &&
          item.apogee === '27000123' && item.annee === ANNEE_UNIVERSITAIRE
          ? { ...item, apogee: APOGEE_ETUDIANT_DEMO }
          : item);
      }
    } catch {
      // Une liste illisible est remplacée par les inscriptions fictives.
    }
    return [...INSCRIPTIONS_DEMO];
  }

  private lireSession(): Session | null {
    try {
      const brut = this.document.defaultView?.sessionStorage.getItem(CLE_SESSION);
      const session = brut ? JSON.parse(brut) as Partial<InscriptionEtudiant> & { role?: string } : null;
      if (session?.role === 'professeur' && session.email === EMAIL_PROFESSEUR_DEMO) {
        return { role: 'professeur', email: EMAIL_PROFESSEUR_DEMO };
      }
      if (session?.role === 'etudiant' && typeof session.email === 'string' && typeof session.apogee === 'string') {
        const inscription = this.trouverEtudiant(session.email, session.apogee);
        return inscription ? this.sessionEtudiant(inscription) : null;
      }
    } catch {
      // Le formulaire de connexion reste utilisable.
    }
    return null;
  }

  private ouvrirSession(session: Session | null): void {
    this.connexion.set(session);
    try {
      const stockage = this.document.defaultView?.sessionStorage;
      if (session) {
        stockage?.setItem(CLE_SESSION, JSON.stringify({
          role: session.role,
          email: session.email,
          apogee: session.role === 'etudiant' ? session.apogee : undefined,
        }));
      } else {
        stockage?.removeItem(CLE_SESSION);
      }
    } catch {
      // La connexion reste utilisable jusqu’au prochain rechargement.
    }
  }
}
