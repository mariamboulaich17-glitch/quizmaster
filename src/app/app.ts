import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { TranslationService } from './core/services/translation.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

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
