import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { RoleService } from './core/services/role.service';
import { TranslationService } from './core/services/translation.service';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

// Routes de passage d'une évaluation : aucune navigation pour éviter les distractions.
const ROUTES_EVALUATION = /^\/(quiz|passer-quiz|examen)\//;

const CLE_THEME = 'quizmaster_theme_v1';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  readonly traduction = inject(TranslationService);
  private readonly document = inject(DOCUMENT);
  protected readonly themeSombre = signal(this.lireThemeSombre());

  protected readonly role = inject(RoleService);
  protected readonly codeRefuse = signal(false);
  private readonly router = inject(Router);
  protected readonly enEvaluation = toSignal(
    this.router.events.pipe(
      filter((evenement) => evenement instanceof NavigationEnd),
      map((evenement) => ROUTES_EVALUATION.test(evenement.urlAfterRedirects)),
    ),
    { initialValue: false },
  );

  protected connecter(event: Event, code: string): void {
    event.preventDefault();
    this.codeRefuse.set(!this.role.connecter(code));
  }

  protected deconnecter(): void {
    this.role.deconnecter();
    if (this.router.url.startsWith('/creer-quiz')) {
      void this.router.navigateByUrl('/catalogue');
    }
  }

  constructor() {
    this.appliquerTheme();
  }

  protected basculerTheme(): void {
    this.themeSombre.update(sombre => !sombre);
    this.appliquerTheme();

    try {
      this.document.defaultView?.localStorage.setItem(CLE_THEME, this.themeSombre() ? 'dark' : 'light');
    } catch {
      // Le thème peut toujours changer pour la session en cours.
    }
  }

  changerLangue(code: string): void {
    if (code === 'fr' || code === 'en' || code === 'ar') {
      this.traduction.setLangue(code);
    }
  }

  private lireThemeSombre(): boolean {
    try {
      return this.document.defaultView?.localStorage.getItem(CLE_THEME) === 'dark';
    } catch {
      return false;
    }
  }

  private appliquerTheme(): void {
    this.document.documentElement.dataset['theme'] = this.themeSombre() ? 'dark' : 'light';
  }
}
