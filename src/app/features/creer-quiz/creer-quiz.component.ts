import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { Quiz } from '../../shared/models/quiz.model';

const MIN_QUESTIONS = 5;
const NB_OPTIONS = 4;

function minimumQuestionsValidator(min: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const arr = control as FormArray;
    return arr && arr.length >= min ? null : { minQuestions: { required: min, actual: arr?.length ?? 0 } };
  };
}

@Component({
  selector: 'app-creer-quiz',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './creer-quiz.component.html',
  styleUrl: './creer-quiz.component.scss'
})
export class CreerQuizComponent {
  private readonly fb = inject(FormBuilder);
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);

  readonly minQuestions = MIN_QUESTIONS;
  readonly difficultes = ['Facile', 'Moyen', 'Difficile'] as const;
  readonly soumis = signal<boolean>(false);

  readonly form: FormGroup = this.fb.group({
    titre: ['', [Validators.required, Validators.minLength(3)]],
    categorie: ['', [Validators.required, Validators.minLength(2)]],
    difficulte: ['Facile', [Validators.required]],
    dureeParQuestion: [20, [Validators.required, Validators.min(5), Validators.max(120)]],
    questions: this.fb.array([], [minimumQuestionsValidator(MIN_QUESTIONS)])
  });

  constructor() {
    for (let i = 0; i < MIN_QUESTIONS; i++) {
      this.ajouterQuestion();
    }
  }

  get questionsArray(): FormArray<FormGroup> {
    return this.form.get('questions') as FormArray<FormGroup>;
  }

  optionsArray(questionIndex: number): FormArray {
    return this.questionsArray.at(questionIndex).get('options') as FormArray;
  }

  private creerQuestionGroup(): FormGroup {
    const optionsControls = Array.from({ length: NB_OPTIONS }, () =>
      this.fb.control('', [Validators.required])
    );

    return this.fb.group({
      enonce: ['', [Validators.required, Validators.minLength(4)]],
      options: this.fb.array(optionsControls),
      bonneReponseIndex: [0, [Validators.required, Validators.min(0), Validators.max(NB_OPTIONS - 1)]]
    });
  }

  ajouterQuestion(): void {
    this.questionsArray.push(this.creerQuestionGroup());
  }

  supprimerQuestion(index: number): void {
    if (this.questionsArray.length > MIN_QUESTIONS) {
      this.questionsArray.removeAt(index);
    }
  }

  enregistrerQuiz(): void {
    this.soumis.set(true);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const valeur = this.form.value;
    const nouveauQuiz = {
      id: `quiz-${Date.now()}`,
      titre: String(valeur.titre).trim(),
      categorie: String(valeur.categorie).trim(),
      difficulte: valeur.difficulte,
      dureeParQuestion: Number(valeur.dureeParQuestion),
      questions: (valeur.questions as Array<{
        enonce: string;
        options: string[];
        bonneReponseIndex: number;
      }>).map((q, idx) => ({
        id: `q-${Date.now()}-${idx + 1}`,
        enonce: q.enonce.trim(),
        options: q.options.map((opt) => opt.trim()),
        bonneReponseIndex: Number(q.bonneReponseIndex)
      }))
    } as unknown as Quiz;

    this.quizService.ajouterQuiz(nouveauQuiz);
    this.router.navigate(['/catalogue']);
  }
}