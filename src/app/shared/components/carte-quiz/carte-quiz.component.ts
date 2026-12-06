import { Component, input, output } from '@angular/core';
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
  readonly quiz = input.required<Quiz>();
  readonly selectionner = output<string>();

  onDemarrer(): void {
    this.selectionner.emit(this.quiz().id);
  }
}