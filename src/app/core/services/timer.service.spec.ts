import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TimerService } from './timer.service';

describe('TimerService', () => {
  let timer: TimerService;

  afterEach(() => vi.useRealTimers());

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [TimerService] });
    timer = TestBed.inject(TimerService);
  });

  it('décompte puis appelle onFin une seule fois', () => {
    const fin = vi.fn();
    timer.demarrer(3, fin);
    vi.advanceTimersByTime(1000);
    expect(timer.tempsRestant()).toBe(2);
    vi.advanceTimersByTime(2000);
    expect(timer.tempsRestant()).toBe(0);
    expect(fin).toHaveBeenCalledTimes(1);
    expect(timer.etat()).toBe('arrete');
  });

  it('met en pause et reprend sans perdre de temps', () => {
    timer.demarrer(10);
    vi.advanceTimersByTime(3000);
    timer.pause();
    vi.advanceTimersByTime(5000);
    expect(timer.tempsRestant()).toBe(7);
    timer.reprendre();
    vi.advanceTimersByTime(2000);
    expect(timer.tempsRestant()).toBe(5);
    timer.arreter();
  });

  it('ajoute du temps', () => {
    timer.demarrer(10);
    timer.ajouter(15);
    expect(timer.tempsRestant()).toBe(25);
    expect(timer.total()).toBe(25);
    timer.arreter();
  });

  it('passe en niveau critique sous 10 secondes', () => {
    timer.demarrer(60);
    vi.advanceTimersByTime(51000);
    expect(timer.niveau()).toBe('critique');
    timer.arreter();
  });
});
