import {
  ChangeDetectionStrategy, Component, HostListener, OnDestroy, computed, inject, signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BarreProgressionComponent } from '../../shared/components/barre-progression/barre-progression.component';
import { QuizSessionService } from '../../core/services/quiz-session.service';
import { TimerService } from '../../core/services/timer.service';
import { BONUS_TEMPS_SECONDES, lireParametres } from '../../core/utils/session.utils';
import { QuizService } from '../../core/services/quiz.service';
import { TranslationService } from '../../core/services/translation.service';
import { ClassementComponent } from '../../shared/components/classement/classement.component';

@Component({
  selector: 'app-passage-quiz',
  standalone: true,
  imports: [BarreProgressionComponent, ClassementComponent, RouterLink],
  providers: [TimerService, QuizSessionService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (s.quiz(); as q) {
      <header class="entete">
        <div>
          <h2><bdi>{{ q.titre }}</bdi></h2>
          <span class="mode">{{ traduction.traduire(s.estExamen() ? 'TYPE.examen' : 'TYPE.test') }}</span>
        </div>
        <div class="outils">
          @if (!s.estExamen()) {
            <div class="badge">⭐ {{ s.pointsTotal() }}</div>
            @if (s.serie() >= 2) { <div class="badge feu">🔥 ×{{ s.serie() }}</div> }
          }
          <div class="chrono" role="timer" [attr.data-niveau]="timer.niveau()">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <circle class="fond" cx="22" cy="22" r="18" />
              <circle class="arc" cx="22" cy="22" r="18" transform="rotate(-90 22 22)"
                      [attr.stroke-dasharray]="circonference" [attr.stroke-dashoffset]="decalage()" />
            </svg>
            <span>{{ timer.formate() }}</span>
          </div>
          @if (!s.estExamen()) {
            <button type="button" class="icone" (click)="s.pause()" [attr.aria-label]="traduction.traduire('SESSION.PAUSE')">⏸</button>
          }
        </div>
      </header>

      <app-barre-progression
        [courant]="s.index() + 1" [total]="s.total()"
        [etats]="s.etatsSegments()" [navigable]="s.estExamen()"
        (aller)="s.aller($event)" />

      @if (timer.enPause()) {
        <section class="pause">
          <p>⏸ {{ traduction.traduire('SESSION.PAUSED') }}</p>
          <button type="button" class="primaire" (click)="s.reprendre()">▶ {{ traduction.traduire('SESSION.RESUME') }}</button>
        </section>
      } @else if (s.question(); as qu) {
        <section class="question">
          <h3 id="enonce"><bdi>{{ qu.texte }}</bdi></h3>

          <div class="options" role="group" aria-labelledby="enonce">
            @for (opt of qu.options; track $index) {
              <button type="button" class="option" [attr.data-etat]="etatOption($index)"
                      [attr.aria-pressed]="s.choix() === $index"
                      [disabled]="s.verrouillee() || s.optionsEliminees().includes($index)"
                      (click)="s.choisir($index)">
                <span class="lettre">{{ lettres[$index] }}</span>
                <bdi class="txt">{{ opt }}</bdi>
              </button>
            }
          </div>

          <div aria-live="polite">
            @if (s.correctionVisible()) {
              <div class="feedback" [class.ok]="s.estCorrect()">
                <strong>{{ traduction.traduire(messageCorrection()) }}</strong>
                @if (s.estCorrect()) {
                  <span class="gain">+{{ s.pointsQuestion() }} pts</span>
                } @else {
                  <p>{{ traduction.traduire('RESULTS.CORRECT_ANSWER') }} : <bdi>{{ qu.options[qu.indexBonneReponse] }}</bdi></p>
                }
                @if (qu.explication) { <p class="explication">💡 <bdi>{{ qu.explication }}</bdi></p> }
              </div>
            }
          </div>
        </section>

        <footer class="actions">
          @if (!s.estExamen()) {
            <div class="jokers">
              <button type="button" class="joker" [disabled]="!s.peutCinquante()" (click)="s.cinquante()">
                🎯 50/50 <b>{{ s.jokers().cinquante }}</b>
              </button>
              <button type="button" class="joker" [disabled]="!s.peutTemps()" (click)="s.tempsBonus()">
                ⏱ <bdi>+{{ bonusTemps }} s</bdi> <b>{{ s.jokers().temps }}</b>
              </button>
              <button type="button" class="joker" [disabled]="!s.peutPasser()" (click)="s.passer()">
                ⏭ {{ traduction.traduire('SESSION.SKIP') }} <b>{{ s.jokers().passer }}</b>
              </button>
            </div>

            @if (!s.verrouillee()) {
              <button type="button" class="primaire" [disabled]="s.choix() === null" (click)="s.valider()">{{ traduction.traduire('PLAY.VALIDATE') }}</button>
            } @else {
              <button type="button" class="primaire" (click)="s.suivant()">
                {{ traduction.traduire(s.estDerniere() ? 'PLAY.SHOW_RESULTS' : 'PLAY.NEXT') }}
              </button>
            }
          } @else {
            <div class="nav-examen">
              <button type="button" (click)="s.precedent()" [disabled]="s.index() === 0">{{ traduction.traduire('SESSION.PREVIOUS') }}</button>
              <button type="button" [class.actif]="s.marqueeCourante()" (click)="s.basculerMarque()">
                🚩 {{ traduction.traduire(s.marqueeCourante() ? 'SESSION.MARKED' : 'SESSION.MARK') }}
              </button>
              <button type="button" class="primaire" (click)="suivantOuFin()">
                {{ traduction.traduire(s.estDerniere() ? 'SESSION.FINISH' : 'PLAY.NEXT') }}
              </button>
            </div>
          }
        </footer>

        <div class="bas">
          <button type="button" class="lien" (click)="confirmerFin.set(true)">{{ traduction.traduire('SESSION.FINISH_NOW') }}</button>
          <button type="button" class="lien danger" (click)="s.abandonner()">{{ traduction.traduire('SESSION.QUIT') }}</button>
        </div>
        <p class="aide">{{ traduction.traduire('SESSION.SHORTCUTS') }}</p>
      }

      @if (confirmerFin()) {
        <div class="voile">
          <div class="modale" role="dialog" aria-modal="true" aria-labelledby="titre-modale">
            <h3 id="titre-modale">{{ traduction.traduire('SESSION.CONFIRM') }}</h3>
            @if (s.nbSansReponse() > 0) {
              <p>⚠️ {{ traduction.traduire('SESSION.UNANSWERED_COUNT', { nombre: s.nbSansReponse() }) }}</p>
            } @else {
              <p>✅ {{ traduction.traduire('SESSION.ALL_ANSWERED') }}</p>
            }
            @if (s.nbMarquees() > 0) { <p>🚩 {{ traduction.traduire('SESSION.MARKED_COUNT', { nombre: s.nbMarquees() }) }}</p> }
            <div class="boutons">
              <button type="button" (click)="confirmerFin.set(false)">{{ traduction.traduire('SESSION.CONTINUE') }}</button>
              <button type="button" class="primaire" (click)="s.terminer()">{{ traduction.traduire('SESSION.FINISH') }}</button>
            </div>
          </div>
        </div>
      }
    } @else if (chargement()) {
      <p role="status">{{ traduction.traduire('PLAY.LOADING') }}</p>
    } @else if (quiz(); as q) {
      <h2><bdi>{{ q.titre }}</bdi></h2>
      <p class="mode">{{ traduction.traduire(q.type === 'examen' ? 'TYPE.HELP_examen' : 'TYPE.HELP_test') }}</p>
      <form class="demarrage" (submit)="demarrer($event, saisie.value)">
        <label for="pseudo">{{ traduction.traduire('PLAY.PSEUDO') }}</label>
        <input #saisie id="pseudo" type="text" maxlength="24" autocomplete="nickname" required
               [placeholder]="traduction.traduire('PLAY.PSEUDO_PLACEHOLDER')" />
        <button type="submit" class="primaire">{{ traduction.traduire('PLAY.START') }}</button>
        <a routerLink="/catalogue">{{ traduction.traduire('PLAY.BACK') }}</a>
      </form>
      <app-classement [quizId]="q.id" />
    } @else {
      <p>{{ traduction.traduire('PLAY.UNAVAILABLE') }}</p>
      <a routerLink="/catalogue">{{ traduction.traduire('PLAY.BACK') }}</a>
    }
  `,
  styles: [`
    :host { --qm-primaire: var(--accent); --qm-fond: var(--surface); --qm-texte: var(--text); --qm-bord: var(--border);
      --qm-piste: var(--surface-muted); --qm-carte: var(--accent-soft); display: block; max-width: 680px; margin: 0 auto; padding: 1rem; color: var(--qm-texte); }
    h2 { margin: 0; font-size: 1.25rem; }
    .mode { font-size: .8rem; opacity: .75; }
    .entete { display: flex; justify-content: space-between; align-items: center; gap: .5rem; flex-wrap: wrap; }
    .outils { display: flex; align-items: center; gap: .5rem; }
    .badge { padding: .25rem .6rem; border-radius: 999px; background: var(--accent-soft); color: var(--accent-text); font-weight: 700; font-size: .85rem; }
    .badge.feu { background: #ffedd5; color: #9a3412; }
    .chrono { position: relative; width: 52px; height: 52px; display: grid; place-items: center; font-weight: 700;
      font-size: .72rem; font-variant-numeric: tabular-nums; }
    .chrono svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .chrono .fond { fill: none; stroke: var(--qm-piste); stroke-width: 4; }
    .chrono .arc { fill: none; stroke: #16a34a; stroke-width: 4; stroke-linecap: round; transition: stroke-dashoffset .3s linear; }
    .chrono[data-niveau='attention'] .arc { stroke: #f59e0b; }
    .chrono[data-niveau='critique'] .arc { stroke: #dc2626; }
    .chrono[data-niveau='critique'] span { color: #dc2626; animation: pulse 1s infinite; }
    @keyframes pulse { 50% { opacity: .45; } }
    .icone { border: 1px solid var(--qm-bord); background: var(--qm-fond); color: inherit; border-radius: 10px; width: 36px; height: 36px; cursor: pointer; }
    .question h3 { margin: 1rem 0 .75rem; line-height: 1.35; }
    .options { display: grid; gap: .55rem; }
    .option { display: flex; gap: .7rem; align-items: center; text-align: start; padding: .75rem 1rem; font-size: 1rem;
      border: 2px solid var(--qm-bord); border-radius: 12px; background: var(--qm-fond); color: inherit; cursor: pointer;
      transition: border-color .15s, background .15s, transform .1s; }
    .option:hover:not(:disabled) { border-color: var(--qm-primaire); transform: translateY(-1px); }
    .option[data-etat='selectionne'] { border-color: var(--qm-primaire); background: var(--accent-soft); color: var(--text); }
    .option[data-etat='correcte'] { border-color: #16a34a; background: var(--success-bg); color: var(--success); }
    .option[data-etat='incorrecte'] { border-color: #dc2626; background: var(--danger-bg); color: var(--danger); }
    .option[data-etat='neutre'] { opacity: .6; }
    .option[data-etat='elimine'] { opacity: .3; text-decoration: line-through; }
    .lettre { flex: none; width: 1.8rem; height: 1.8rem; display: grid; place-items: center; border-radius: 50%;
      background: var(--qm-piste); color: var(--qm-texte); font-weight: 700; font-size: .85rem; }
    .feedback { margin-top: 1rem; padding: .8rem 1rem; border-radius: 12px; background: var(--danger-bg); color: var(--danger); }
    .feedback.ok { background: var(--success-bg); color: var(--success); }
    .feedback p { margin: .35rem 0 0; }
    .gain { margin-inline-start: .5rem; font-weight: 700; }
    .explication { font-size: .92rem; }
    .actions { margin-top: 1.1rem; display: grid; gap: .8rem; }
    .jokers { display: flex; gap: .5rem; flex-wrap: wrap; }
    .joker { padding: .45rem .75rem; border-radius: 999px; border: 1px solid var(--qm-bord); background: var(--qm-fond);
      color: inherit; cursor: pointer; font-size: .85rem; }
    .joker:disabled { opacity: .4; cursor: not-allowed; }
    .nav-examen { display: flex; gap: .5rem; flex-wrap: wrap; }
    .nav-examen button, .boutons button { padding: .6rem 1rem; border-radius: 10px; border: 1px solid var(--qm-bord);
      background: var(--qm-fond); color: inherit; cursor: pointer; }
    .nav-examen button.actif { border-color: #f59e0b; background: #fef3c7; color: #78350f; }
    .primaire { padding: .75rem 1.4rem; border: 0 !important; border-radius: 12px; background: var(--qm-primaire) !important;
      color: var(--on-accent) !important; font-size: 1rem; cursor: pointer; }
    .primaire:disabled { opacity: .45; cursor: not-allowed; }
    .nav-examen .primaire { margin-inline-start: auto; }
    .bas { display: flex; justify-content: space-between; margin-top: 1rem; }
    .lien { background: none; border: 0; color: var(--qm-primaire); cursor: pointer; text-decoration: underline; font-size: .85rem; }
    .lien.danger { color: #dc2626; }
    .demarrage { display: grid; gap: .6rem; justify-items: start; margin-block: 1rem; }
    .demarrage input { padding: .7rem; border: 1px solid var(--qm-bord); border-radius: 10px; background: var(--qm-fond); color: inherit; font: inherit; }
    .aide { font-size: .75rem; opacity: .6; margin-top: .5rem; }
    .pause { text-align: center; padding: 3rem 1rem; font-size: 1.3rem; display: grid; gap: 1rem; justify-items: center; }
    .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .55); display: grid; place-items: center; z-index: 50; padding: 1rem; }
    .modale { background: var(--qm-fond); color: var(--qm-texte); padding: 1.4rem; border-radius: 16px; max-width: 360px; width: 100%; }
    .boutons { display: flex; gap: .6rem; justify-content: flex-end; margin-top: 1rem; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
  `],
})
export class PassageQuizComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);
  readonly traduction = inject(TranslationService);
  readonly s = inject(QuizSessionService);
  readonly timer = inject(TimerService);

  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  readonly chargement = this.quizService.chargement;
  readonly quiz = computed(() => {
    const quiz = this.quizService.getQuizById(this.params().get('id') ?? '');
    return quiz?.questions.length ? quiz : undefined;
  });

  readonly lettres = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  readonly bonusTemps = BONUS_TEMPS_SECONDES;
  readonly confirmerFin = signal(false);
  readonly circonference = 2 * Math.PI * 18;
  readonly decalage = computed(() => this.circonference * (1 - this.timer.ratio()));

  demarrer(event: Event, pseudo: string): void {
    event.preventDefault();
    const quiz = this.quiz();
    if (!quiz || !pseudo.trim()) return;
    const qp = this.route.snapshot.queryParamMap;
    this.s.pseudo = pseudo.trim();
    this.s.initialiser(quiz.id, lireParametres(qp), qp.get('nouveau') === '1');
  }

  ngOnDestroy(): void {
    this.s.sauvegarder(); // reprise possible si l'utilisateur quitte la page
  }

  etatOption(i: number): string {
    const q = this.s.question();
    if (!q) return '';
    if (this.s.optionsEliminees().includes(i)) return 'elimine';
    if (this.s.correctionVisible()) {
      if (i === q.indexBonneReponse) return 'correcte';
      if (i === this.s.choix()) return 'incorrecte';
      return 'neutre';
    }
    return this.s.choix() === i ? 'selectionne' : '';
  }

  messageCorrection(): string {
    if (this.s.estCorrect()) return 'PLAY.CORRECT';
    return this.s.choix() === null ? 'RESULTS.UNANSWERED' : 'PLAY.INCORRECT';
  }

  suivantOuFin(): void {
    if (this.s.estDerniere()) this.confirmerFin.set(true);
    else this.s.suivant();
  }

  // --- Clavier
  @HostListener('window:keydown', ['$event'])
  surClavier(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const cible = e.target as HTMLElement | null;
    if (cible?.closest('input, textarea, select')) return;
    const k = e.key.toLowerCase();

    if (this.confirmerFin()) {
      if (k === 'escape') this.confirmerFin.set(false);
      return;
    }
    if (this.timer.enPause()) {
      if (k === 'p' || (k === 'enter' && cible?.tagName !== 'BUTTON')) {
        e.preventDefault();
        this.s.reprendre();
      }
      return;
    }
    if (/^[1-9]$/.test(k)) this.s.choisir(Number(k) - 1);
    else if (/^[a-h]$/.test(k)) this.s.choisir(k.charCodeAt(0) - 97);
    else if (k === 'p') this.s.pause();
    else if (k === 'f' && this.s.estExamen()) this.s.basculerMarque();
    else if (k === 'arrowright' && this.s.estExamen()) this.s.suivant();
    else if (k === 'arrowleft') this.s.precedent();
    else if (k === 'enter' && cible?.tagName !== 'BUTTON') {
      e.preventDefault();
      if (this.s.estExamen()) this.suivantOuFin();
      else if (this.s.verrouillee()) this.s.suivant();
      else this.s.valider();
    }
  }

  @HostListener('document:visibilitychange')
  surVisibilite(): void {
    if (!document.hidden) return;
    if (this.s.estExamen()) this.s.signalerSortie(); // anti-triche : on compte les sorties
    else this.s.pause(); // entraînement : pause automatique
  }

  @HostListener('window:beforeunload')
  avantFermeture(): void {
    this.s.sauvegarder();
  }
}
