import { Injectable, computed, effect, signal } from '@angular/core';

interface CompteARebours {
  echeance: number;
  onFin?: () => void;
}

@Injectable({ providedIn: 'root' })
export class TimerService {
  private readonly compteARebours = signal<CompteARebours | null>(null);
  private readonly duree = signal(0);
  private readonly restant = signal(0);

  readonly tempsRestant = this.restant.asReadonly();
  readonly actif = computed(() => this.compteARebours() !== null);
  readonly tempsEcoule = computed(() => this.duree() - this.restant());
  readonly pourcentage = computed(() => {
    const total = this.duree();
    return total > 0 ? (this.restant() / total) * 100 : 0;
  });
  readonly urgence = computed(() => this.actif() && this.restant() <= 10);
  readonly formate = computed(() => {
    const secondes = this.restant();
    const minutes = Math.floor(secondes / 60).toString().padStart(2, '0');
    return minutes + ':' + (secondes % 60).toString().padStart(2, '0');
  });

  constructor() {
    effect((onCleanup) => {
      const compte = this.compteARebours();
      if (!compte) return;

      const intervalle = setInterval(() => this.actualiser(compte), 250);
      onCleanup(() => clearInterval(intervalle));
    });
  }

  demarrer(dureeSecondes: number, onFin?: () => void): void {
    const duree = Number.isFinite(dureeSecondes) ? Math.max(0, Math.ceil(dureeSecondes)) : 0;
    this.duree.set(duree);
    this.restant.set(duree);

    const compte = { echeance: Date.now() + duree * 1000, onFin };
    this.compteARebours.set(compte);
    if (duree === 0) this.actualiser(compte);
  }

  arreter(): void {
    this.compteARebours.set(null);
  }

  private actualiser(compte: CompteARebours): void {
    if (this.compteARebours() !== compte) return;

    const restant = Math.max(0, Math.ceil((compte.echeance - Date.now()) / 1000));
    this.restant.set(restant);

    if (restant === 0) {
      this.arreter();
      compte.onFin?.();
    }
  }
}
