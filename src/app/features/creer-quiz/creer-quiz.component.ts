import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { TranslationService } from '../../core/services/translation.service';
import { genererCode } from '../../shared/models/code-quiz';
import { DifficulteQuiz, Quiz, TypeEvaluation } from '../../shared/models/quiz.model';

const MIN_QUESTIONS = 5;
const NB_OPTIONS = 4;

type FormulaireQuestion = FormGroup<{
  enonce: FormControl<string>;
  options: FormArray<FormControl<string>>;
  bonneReponseIndex: FormControl<number>;
  explication: FormControl<string>;
}>;

function minimumQuestionsValidator(minimum: number): ValidatorFn {
  return (control) => {
    const nombre = control instanceof FormArray ? control.length : 0;
    return nombre >= minimum ? null : { minQuestions: { required: minimum, actual: nombre } };
  };
}

function longueurMinimale(minimum: number): ValidatorFn {
  return (control) => typeof control.value === 'string' && control.value.trim().length >= minimum
    ? null
    : { longueurMinimale: minimum };
}

function entier(control: AbstractControl): ValidationErrors | null {
  return Number.isInteger(control.value) ? null : { entier: true };
}

@Component({
  selector: 'app-creer-quiz',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './creer-quiz.component.html',
  styleUrl: './creer-quiz.component.scss',
})
export class CreerQuizComponent {
  readonly traduction = inject(TranslationService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly quizService = inject(QuizService);
  private readonly router = inject(Router);

  readonly minQuestions = MIN_QUESTIONS;
  readonly difficultes: readonly DifficulteQuiz[] = ['Facile', 'Moyen', 'Difficile'];
  readonly soumis = signal(false);

  readonly form = this.fb.group({
    type: this.fb.control<TypeEvaluation>('test', Validators.required),
    titre: this.fb.control('', longueurMinimale(3)),
    categorie: this.fb.control('', longueurMinimale(2)),
    difficulte: this.fb.control<DifficulteQuiz>('Facile', Validators.required),
    dureeParQuestion: this.fb.control(20, [entier, Validators.min(5), Validators.max(120)]),
    questions: this.fb.array<FormulaireQuestion>([], minimumQuestionsValidator(MIN_QUESTIONS)),
  });

  constructor() {
    for (let i = 0; i < MIN_QUESTIONS; i++) {
      this.ajouterQuestion();
    }
  }

  get questionsArray(): FormArray<FormulaireQuestion> {
    return this.form.controls.questions;
  }

  optionsArray(index: number): FormArray<FormControl<string>> {
    return this.questionsArray.at(index).controls.options;
  }

  private creerQuestionGroup(): FormulaireQuestion {
    const options = Array.from({ length: NB_OPTIONS }, () =>
      this.fb.control('', longueurMinimale(1))
    );

    return this.fb.group({
      enonce: this.fb.control('', longueurMinimale(4)),
      options: this.fb.array(options),
      explication: this.fb.control('', longueurMinimale(4)),
      bonneReponseIndex: this.fb.control(0, [entier, Validators.min(0), Validators.max(NB_OPTIONS - 1)]),
    });
  }

  questionsPretes(): number {
    return this.questionsArray.controls.filter((question) => question.valid).length;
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

    const { type, titre, categorie, difficulte, dureeParQuestion, questions } = this.form.getRawValue();
    const instant = Date.now();
    const nouveauQuiz: Quiz = {
      id: `quiz-${instant}`,
      titre: titre.trim(),
      categorie: categorie.trim(),
      difficulte,
      type,
      code: genererCode(type, new Set(this.quizService.quizzes().map((quiz) => quiz.code))),
      dureeParQuestion,
      questions: questions.map(({ enonce, options, bonneReponseIndex, explication }, index) => ({
        id: `q-${instant}-${index + 1}`,
        enonce: enonce.trim(),
        choix: options.map((option, position) => ({
          id: `choix-${position + 1}`,
          texte: option.trim(),
        })),
        bonneReponseId: `choix-${bonneReponseIndex + 1}`,
        explication: explication.trim(),
      })),
    };

    this.quizService.ajouterQuiz(nouveauQuiz);
    void this.router.navigate(['/catalogue']);
  }
}
