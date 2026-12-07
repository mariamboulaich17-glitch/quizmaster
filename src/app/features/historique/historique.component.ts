import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PartiesService } from '../../core/services/parties.service';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './historique.component.html',
  styleUrl: './historique.component.scss'
})
export class HistoriqueComponent {
  protected readonly parties = inject(PartiesService);
  protected readonly traduction = inject(TranslationService);
  private readonly formatDate = computed(() => new Intl.DateTimeFormat(this.traduction.langue(), {
    dateStyle: 'medium',
    timeStyle: 'short'
  }));

  protected afficherDate(date: string): string {
    return this.formatDate().format(new Date(date));
  }
}
