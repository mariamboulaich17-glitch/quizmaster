import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';

export type LangueCode = 'fr' | 'en' | 'ar';
type Dictionnaire = Record<string, unknown>;
type Parametres = Readonly<Record<string, string | number>>;

const STORAGE_LANG_KEY = 'quizmaster_lang_v1';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly langueSelectionnee = signal<LangueCode>(this.lireLangueInitiale());
  private readonly dictionnaire = signal<Dictionnaire>({});

  readonly langue = this.langueSelectionnee.asReadonly();
  readonly direction = computed(() => this.langue() === 'ar' ? 'rtl' : 'ltr');

  constructor() {
    effect((onCleanup) => {
      const code = this.langue();
      this.document.documentElement.lang = code;
      this.document.documentElement.dir = this.direction();

      try {
        localStorage.setItem(STORAGE_LANG_KEY, code);
      } catch {
        // La langue active reste utilisable lorsque le stockage est inaccessible.
      }

      const chargement = this.chargerDictionnaire(code).pipe(
        catchError(() => code === 'fr' ? of({}) : this.chargerDictionnaire('fr')),
        catchError(() => of({})),
      ).subscribe((dictionnaire) => this.dictionnaire.set(dictionnaire));

      onCleanup(() => chargement.unsubscribe());
    });
  }

  setLangue(code: LangueCode): void {
    this.langueSelectionnee.set(code);
  }

  traduire(cle: string, parametres?: Parametres): string {
    let texte: unknown = this.dictionnaire();

    for (const partie of cle.split('.')) {
      if (!texte || typeof texte !== 'object' || !Object.hasOwn(texte, partie)) {
        return cle;
      }
      texte = (texte as Dictionnaire)[partie];
    }

    if (typeof texte !== 'string') {
      return cle;
    }

    return parametres
      ? texte.replace(/\{(\w+)\}/g, (jeton, nom: string) => String(parametres[nom] ?? jeton))
      : texte;
  }

  private chargerDictionnaire(code: LangueCode) {
    return this.http.get<Dictionnaire>(`assets/i18n/${code}.json`);
  }

  private lireLangueInitiale(): LangueCode {
    try {
      const code = localStorage.getItem(STORAGE_LANG_KEY);
      if (code === 'fr' || code === 'en' || code === 'ar') {
        return code;
      }
    } catch {
      // Le français sert de langue par défaut.
    }
    return 'fr';
  }
}
