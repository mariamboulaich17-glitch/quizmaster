import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ANNEE_UNIVERSITAIRE, AuthService, apogeeEstValide } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-espace-professeur',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './espace-professeur.component.html',
  styleUrl: './espace-professeur.component.scss',
})
export class EspaceProfesseurComponent {
  private readonly auth = inject(AuthService);
  private readonly formulaires = inject(FormBuilder).nonNullable;

  protected readonly traduction = inject(TranslationService);
  protected readonly inscriptions = this.auth.inscriptions;
  protected readonly anneeUniversitaire = ANNEE_UNIVERSITAIRE;
  protected readonly statut = signal<'ok' | 'invalid' | 'existing' | null>(null);
  protected readonly formulaire = this.formulaires.group({
    nom: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    apogee: this.formulaires.control('', [
      Validators.required,
      control => apogeeEstValide(control.value) ? null : { formatApogee: true },
    ]),
    annee: [ANNEE_UNIVERSITAIRE, [Validators.required, Validators.pattern(/^\d{4}[-–—]\d{4}$/)]],
  });

  protected inscrire(): void {
    this.formulaire.markAllAsTouched();
    if (this.formulaire.invalid) {
      this.statut.set('invalid');
      return;
    }

    const { nom, email, apogee, annee } = this.formulaire.getRawValue();
    const statut = this.auth.inscrireEtudiant({
      nom: nom.trim(),
      email: email.trim(),
      apogee: apogee.trim(),
      annee: annee.trim(),
    });
    this.statut.set(statut);
    if (statut === 'ok') {
      this.formulaire.reset({ annee });
    }
  }
}
