import { Component, computed, inject, input } from '@angular/core';
import { PartiesService } from '../../../core/services/parties.service';
import { TranslationService } from '../../../core/services/translation.service';

@Component({
  selector: 'app-classement',
  standalone: true,
  templateUrl: './classement.component.html',
  styleUrl: './classement.component.scss'
})
export class ClassementComponent {
  readonly quizId = input.required<string>();

  private readonly parties = inject(PartiesService);
  protected readonly traduction = inject(TranslationService);
  protected readonly classement = computed(() => this.parties.classementPour(this.quizId()));
}
