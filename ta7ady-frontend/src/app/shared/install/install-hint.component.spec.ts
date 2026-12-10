import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  InstallHintComponent,
  detectInstallPlatform,
  isInstalledApp,
} from './install-hint.component';

// jsdom ships no matchMedia; the component guards for that, and these specs
// stub it to drive the standalone check.
function stubMatchMedia(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

function stubUserAgent(userAgent: string): void {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    get: () => userAgent,
  });
}

function stubNavigator(parts: {
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
}): void {
  if (parts.platform !== undefined) {
    Object.defineProperty(window.navigator, 'platform', {
      configurable: true,
      get: () => parts.platform,
    });
  }
  if (parts.maxTouchPoints !== undefined) {
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      configurable: true,
      get: () => parts.maxTouchPoints,
    });
  }
  if (parts.standalone !== undefined) {
    Object.defineProperty(window.navigator, 'standalone', {
      configurable: true,
      get: () => parts.standalone,
    });
  }
}

function stubInstallEvent(): void {
  Object.defineProperty(window, 'onbeforeinstallprompt', { configurable: true, value: null });
}

describe('InstallHintComponent', () => {
  beforeEach(async () => {
    Reflect.deleteProperty(window, 'matchMedia');
    await TestBed.configureTestingModule({ imports: [InstallHintComponent] }).compileComponents();
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
    Reflect.deleteProperty(window.navigator, 'userAgent');
    Reflect.deleteProperty(window.navigator, 'platform');
    Reflect.deleteProperty(window.navigator, 'maxTouchPoints');
    Reflect.deleteProperty(window.navigator, 'standalone');
    Reflect.deleteProperty(window, 'onbeforeinstallprompt');
  });

  it('shows nothing when the app is already installed (standalone)', () => {
    stubMatchMedia(true);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.install-chip')).toBeNull();
  });

  it('opens the instruction sheet from the header chip', () => {
    stubMatchMedia(false);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (el.querySelector('.install-chip') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeTruthy();
    (el.querySelector('.sheet-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('moves focus into the sheet and restores it to the chip on close', () => {
    stubMatchMedia(false);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const chip = el.querySelector('.install-chip') as HTMLButtonElement;
    chip.focus();

    vi.useFakeTimers();
    try {
      chip.click();
      fixture.detectChanges();
      vi.runOnlyPendingTimers();
      expect(document.activeElement).toBe(el.querySelector('.sheet-close'));

      (el.querySelector('.sheet-close') as HTMLButtonElement).click();
      fixture.detectChanges();
      vi.runOnlyPendingTimers();
      expect(document.activeElement).toBe(chip);
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes the sheet on Escape', () => {
    stubMatchMedia(false);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (el.querySelector('.install-chip') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('.sheet') as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('shows the Safari share steps when iOS is detected', () => {
    stubMatchMedia(false);
    stubUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    );
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (el.querySelector('.install-chip') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('.step')?.textContent).toContain(
      'من زر المشاركة في سفاري اختر «إضافة إلى الشاشة الرئيسية».',
    );
  });

  it('detects an iPad that reports the desktop Mac user agent', () => {
    const nav = {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      platform: 'MacIntel',
      maxTouchPoints: 5,
    } as unknown as Navigator;
    expect(detectInstallPlatform(nav)).toBe('ios');
  });

  it('classifies Android by user agent', () => {
    stubInstallEvent();
    const nav = {
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    } as unknown as Navigator;
    expect(detectInstallPlatform(nav)).toBe('android');
  });

  it('classifies a touch-enabled desktop as desktop, not Android', () => {
    stubInstallEvent();
    const nav = {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
      maxTouchPoints: 10,
    } as unknown as Navigator;
    expect(detectInstallPlatform(nav)).toBe('desktop');
  });

  it('falls back to other when the install event is unavailable', () => {
    const nav = {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      platform: 'Linux x86_64',
      maxTouchPoints: 0,
    } as unknown as Navigator;
    expect(detectInstallPlatform(nav)).toBe('other');
  });

  it('treats navigator.standalone as installed on iOS', () => {
    stubMatchMedia(false);
    stubNavigator({ standalone: true });
    expect(isInstalledApp()).toBe(true);
  });
});
