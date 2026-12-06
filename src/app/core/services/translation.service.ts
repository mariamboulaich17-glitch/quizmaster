import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type LangueCode = 'fr' | 'en' | 'ar';

const STORAGE_LANG_KEY = 'quizmaster_lang_v1';

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private readonly http = inject(HttpClient);

  readonly langue = signal<LangueCode>(this.lireLangueInitiale());
  private readonly dictionnaire = signal<Record<string, unknown>>({});

  readonly direction = computed<'rtl' | 'ltr'>(() =>
    this.langue() === 'ar' ? 'rtl' : 'ltr'
  );

  constructor() {
    effect(() => {
      const code = this.langue();
      const dir = this.direction();

      if (typeof document !== 'undefined') {
        document.documentElement.lang = code;
        document.documentElement.dir = dir;
      }

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_LANG_KEY, code);
      }

      void this.chargerLangue(code);
    });
  }

  private lireLangueInitiale(): LangueCode {
    if (typeof localStorage !== 'undefined') {
      const sauvegardee = localStorage.getItem(STORAGE_LANG_KEY);
      if (sauvegardee === 'fr' || sauvegardee === 'en' || sauvegardee === 'ar') {
        return sauvegardee;
      }
    }
    return 'fr';
  }

  setLangue(code: LangueCode): void {
    this.langue.set(code);
  }

  async chargerLangue(code: LangueCode): Promise<void> {
    try {
      const data = await firstValueFrom(
        this.http.get<Record<string, unknown>>(`assets/i18n/${code}.json`)
      );
      this.dictionnaire.set(data);
    } catch {
      this.dictionnaire.set({});
    }
  }

  traduire(cle: string): string {
    const parties = cle.split('.');
    let courant: unknown = this.dictionnaire();

    for (const partie of parties) {
      if (courant && typeof courant === 'object' && partie in courant) {
        courant = (courant as Record<string, unknown>)[partie];
      } else {
        return cle;
      }
    }

    return typeof courant === 'string' ? courant : cle;
  }
}