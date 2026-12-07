import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-barre-progression',
  standalone: true,
  template: `
    <div class="libelle">{{ libelleAffiche() }}</div>
    <div
      class="piste"
      role="progressbar"
      [attr.aria-label]="libelleAffiche()"
      [attr.aria-valuenow]="pourcentage()"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div class="rempli" [style.width.%]="pourcentage()"></div>
    </div>
  `,
  styles: `
    .libelle {
      margin-block-end: 0.25rem;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .piste {
      height: 10px;
      overflow: hidden;
      border-radius: 999px;
      background: var(--surface-muted);
    }

    .rempli {
      height: 100%;
      background: var(--accent);
      transition: width 0.3s ease;
    }

    @media (prefers-reduced-motion: reduce) {
      .rempli {
        transition: none;
      }
    }
  `,
})
export class BarreProgressionComponent {
  readonly courant = input.required<number>();
  readonly total = input.required<number>();
  readonly libelle = input('');
  readonly libelleAffiche = computed(
    () => this.libelle() || `Question ${this.courant()} / ${this.total()}`,
  );
  readonly pourcentage = computed(() => {
    const total = this.total();
    const courant = Math.min(total, Math.max(0, this.courant()));
    return total > 0 ? Math.round((courant / total) * 100) : 0;
  });
}
