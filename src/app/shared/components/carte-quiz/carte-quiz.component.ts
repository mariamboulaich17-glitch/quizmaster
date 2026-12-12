import { Component, input, output, inject, signal } from '@angular/core';
import { TranslationService } from '../../../core/services/translation.service';
import { RouterLink } from '@angular/router';
import { Quiz } from '../../models/quiz.model';

@Component({
  selector: 'app-carte-quiz',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './carte-quiz.component.html',
  styleUrl: './carte-quiz.component.scss'
})
export class CarteQuizComponent {
  readonly traduction = inject(TranslationService);
  readonly quiz = input.required<Quiz>();
  readonly selectionner = output<string>();

  readonly copie = signal(false);

  async copierCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.quiz().code);
      this.copie.set(true);
      setTimeout(() => this.copie.set(false), 2000);
    } catch {
      // Le code reste affiché et peut être copié à la main.
    }
  }

  onDemarrer(): void {
    this.selectionner.emit(this.quiz().id);
  }
}