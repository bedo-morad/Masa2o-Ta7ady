import { TestBed } from '@angular/core/testing';
import { InstallHintComponent } from './install-hint.component';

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

describe('InstallHintComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    Reflect.deleteProperty(window, 'matchMedia');
    await TestBed.configureTestingModule({ imports: [InstallHintComponent] }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    Reflect.deleteProperty(window, 'matchMedia');
    Reflect.deleteProperty(window.navigator, 'userAgent');
  });

  it('shows nothing when the app is already installed (standalone)', () => {
    stubMatchMedia(true);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.install-chip')).toBeNull();
    expect(el.querySelector('.install-bar')).toBeNull();
  });

  it('shows the one-time install bar on first visit', () => {
    stubMatchMedia(false);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const bar = (fixture.nativeElement as HTMLElement).querySelector('.install-bar');
    expect(bar?.textContent).toContain('ثبّت التطبيق للوصول السريع');
  });

  it('hides the bar after dismissal, persists it and keeps the chip', () => {
    stubMatchMedia(false);
    const fixture = TestBed.createComponent(InstallHintComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (el.querySelector('.bar-close') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('.install-bar')).toBeNull();
    expect(el.querySelector('.install-chip')).toBeTruthy();
    expect(localStorage.getItem('ta7ady-install-dismissed')).toBe('1');

    const second = TestBed.createComponent(InstallHintComponent);
    second.detectChanges();
    expect((second.nativeElement as HTMLElement).querySelector('.install-bar')).toBeNull();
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
});
