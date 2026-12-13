import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, apogeeEstValide } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './connexion.component.html',
  styleUrl: './connexion.component.scss',
})
export class ConnexionComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formulaires = inject(FormBuilder).nonNullable;

  protected readonly traduction = inject(TranslationService);
  protected readonly professeur = this.route.snapshot.data['role'] === 'professeur';
  protected readonly erreur = signal(false);
  protected readonly formulaire = this.formulaires.group({
    email: ['', [Validators.required, Validators.email]],
    identifiant: this.formulaires.control('', this.professeur ? Validators.required : [
      Validators.required,
      control => apogeeEstValide(control.value) ? null : { formatApogee: true },
    ]),
  });

  protected connecter(): void {
    this.formulaire.markAllAsTouched();
    if (this.formulaire.invalid) {
      return;
    }

    const { email, identifiant } = this.formulaire.getRawValue();
    const connecte = this.professeur
      ? this.auth.connecterProfesseur(email.trim(), identifiant)
      : this.auth.connecterEtudiant(email.trim(), identifiant.trim());

    this.erreur.set(!connecte);
    if (connecte) {
      void this.router.navigateByUrl(this.professeur ? '/professeur' : this.retourEtudiant());
    }
  }

  private retourEtudiant(): string {
    const retour = this.route.snapshot.queryParamMap.get('returnUrl');
    const routeAutorisee = /^\/(?:historique|quiz\/[\w-]+|resultats(?:\/[\w-]+)?)(?:[?#].*)?$/;
    return retour && routeAutorisee.test(retour) ? retour : '/catalogue';
  }
}
