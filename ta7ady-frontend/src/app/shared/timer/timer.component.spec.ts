import { TestBed } from '@angular/core/testing';
import { SettingsService } from '../../services/settings.service';
import { TimerComponent } from './timer.component';
import { vi } from 'vitest';

describe('TimerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TimerComponent] }).compileComponents();
  });

  it('toggles between running and paused', () => {
    const fixture = TestBed.createComponent(TimerComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const toggle = (): HTMLButtonElement =>
      (root.querySelector('button[aria-label="تشغيل"], button[aria-label="إيقاف مؤقت"]') ??
        root.querySelector('button')) as HTMLButtonElement;

    expect(root.querySelector('.timer-digits')?.textContent).toContain('30');
    expect(toggle().getAttribute('aria-label')).toBe('تشغيل');
    toggle().click();
    fixture.detectChanges();
    expect(toggle().getAttribute('aria-label')).toBe('إيقاف مؤقت');
    toggle().click();
    fixture.detectChanges();
    expect(toggle().getAttribute('aria-label')).toBe('تشغيل');
    fixture.destroy();
  });

  it('uses the settings override when timerKey is set', () => {
    localStorage.clear();
    TestBed.inject(SettingsService).setTimerOverride('password', 12);
    const fixture = TestBed.createComponent(TimerComponent);
    fixture.componentRef.setInput('defaultSeconds', 60);
    fixture.componentRef.setInput('timerKey', 'password');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.timer-digits')?.textContent).toContain('12');
    localStorage.clear();
  });

  it('vibrates on timeout when the toggle is on', () => {
    localStorage.clear();
    const vib = vi.fn(() => true);
    Object.defineProperty(window.navigator, 'vibrate', { value: vib, configurable: true });
    try {
      const fixture = TestBed.createComponent(TimerComponent);
      fixture.componentRef.setInput('defaultSeconds', 3);
      fixture.detectChanges();
      TestBed.inject(SettingsService).setVibrate(true);
      vi.useFakeTimers();
      try {
        (
          fixture.nativeElement.querySelector('button[aria-label="تشغيل"]') as HTMLButtonElement
        ).click();
        vi.advanceTimersByTime(4000);
      } finally {
        vi.useRealTimers();
      }
      expect(vib).toHaveBeenCalledWith([200, 100, 200]);
      fixture.componentInstance.ngOnDestroy();
    } finally {
      Object.defineProperty(window.navigator, 'vibrate', { value: undefined, configurable: true });
      localStorage.clear();
    }
  });

  it('stays silent on vibration when the toggle is off', () => {
    localStorage.clear();
    const vib = vi.fn(() => true);
    Object.defineProperty(window.navigator, 'vibrate', { value: vib, configurable: true });
    try {
      const fixture = TestBed.createComponent(TimerComponent);
      fixture.componentRef.setInput('defaultSeconds', 3);
      fixture.detectChanges();
      TestBed.inject(SettingsService).setVibrate(false);
      vi.useFakeTimers();
      try {
        (
          fixture.nativeElement.querySelector('button[aria-label="تشغيل"]') as HTMLButtonElement
        ).click();
        vi.advanceTimersByTime(4000);
      } finally {
        vi.useRealTimers();
      }
      expect(vib).not.toHaveBeenCalled();
      fixture.componentInstance.ngOnDestroy();
    } finally {
      Object.defineProperty(window.navigator, 'vibrate', { value: undefined, configurable: true });
      localStorage.clear();
    }
  });
});
