import { Injectable, signal } from '@angular/core';

const CLE_ROLE = 'quizmaster_role_v1';
// Démonstration uniquement : sans backend, ce code est lisible dans le navigateur.
const CODE_PROFESSEUR = 'prof2026';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly _estProfesseur = signal(this.lire());
  readonly estProfesseur = this._estProfesseur.asReadonly();
  /** Vrai quand le formulaire de connexion doit être affiché. */
  readonly connexionDemandee = signal(false);

  connecter(code: string): boolean {
    if (code.trim() !== CODE_PROFESSEUR) {
      return false;
    }
    this.definir(true);
    this.connexionDemandee.set(false);
    return true;
  }

  deconnecter(): void {
    this.definir(false);
  }

  private definir(professeur: boolean): void {
    this._estProfesseur.set(professeur);
    try {
      sessionStorage.setItem(CLE_ROLE, professeur ? 'professeur' : '');
    } catch {
      // Le rôle reste valable tant que la page est ouverte.
    }
  }

  private lire(): boolean {
    try {
      return sessionStorage.getItem(CLE_ROLE) === 'professeur';
    } catch {
      return false;
    }
  }
}
