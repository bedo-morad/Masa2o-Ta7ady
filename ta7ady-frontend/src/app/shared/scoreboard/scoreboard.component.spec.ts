import { TestBed } from '@angular/core/testing';
import { ScoreboardComponent } from './scoreboard.component';
import { SettingsService } from '../../services/settings.service';

describe('ScoreboardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ScoreboardComponent] }).compileComponents();
  });

  it('prefills empty team names from persisted settings once on init', () => {
    const settings = TestBed.inject(SettingsService);
    settings.setTeamA('الصقور');
    settings.setTeamB('النمور');
    try {
      const fixture = TestBed.createComponent(ScoreboardComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.teamA()).toBe('الصقور');
      expect(fixture.componentInstance.teamB()).toBe('النمور');
    } finally {
      settings.resetAll();
    }
  });

  it('leaves referee-typed names alone; placeholders fall back to settings', () => {
    const settings = TestBed.inject(SettingsService);
    settings.setTeamA('الصقور');
    try {
      const fixture = TestBed.createComponent(ScoreboardComponent);
      fixture.componentRef.setInput('teamA', 'مكتوب');
      fixture.detectChanges();
      const c = fixture.componentInstance;
      expect(c.teamA()).toBe('مكتوب');
      expect(c.teamB()).toBe('');
      expect(c.placeholderA()).toBe('الصقور');
      expect(c.placeholderB()).toBe('الفريق الثاني');
    } finally {
      settings.resetAll();
    }
  });

  it('bumps scores through the rendered controls and allows negative scores', () => {
    const fixture = TestBed.createComponent(ScoreboardComponent);
    const c = fixture.componentInstance;
    c.scoreA.set(2);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const score = (team: string): string | undefined =>
      root.querySelector(`.team-${team} .score`)?.textContent?.trim();
    const bump = (team: string, label: string): void => {
      (
        root.querySelector(`.team-${team} button[aria-label="${label}"]`) as HTMLButtonElement
      ).click();
      fixture.detectChanges();
    };

    bump('a', 'إضافة نقطة');
    expect(score('a')).toBe('3');
    bump('b', 'إنقاص نقطة');
    expect(score('b')).toBe('-1');
  });
});
