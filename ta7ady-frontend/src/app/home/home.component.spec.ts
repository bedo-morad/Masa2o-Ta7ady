import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('creates', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('has a settings gear button and no theme picker', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[aria-label="فتح الإعدادات"]')).toBeTruthy();
    expect(el.querySelector('.themes')).toBeNull();
  });

  it('shows a dismissible Arabic backend wake-up notice', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const notice = fixture.nativeElement.querySelector('.wake-notice') as HTMLElement | null;

    expect(notice?.querySelector('strong')?.textContent).toBe('أول تحميل بعد فترة ممكن ياخد وقت أطول');
    expect(notice?.querySelector('p')?.textContent).toBe(
      'على الخطة المجانية من Render، السيرفر بيتوقف تلقائيًا لو مفيش استخدام لفترة. سيب صفحة اي لعبة مفتوحة لحد ما يشتغل تاني وهتقدر تلعب اللعبة.',
    );
    notice?.querySelector('button')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.wake-notice')).toBeNull();
  });

  it('opens the settings modal from the gear button', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.gear') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-settings-modal')).toBeTruthy();
  });

  it('places the install chip between the gear and the wheel', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const actions = fixture.nativeElement.querySelector('.menu-actions') as HTMLElement;
    const children = Array.from(actions.children);
    expect(children[0].classList.contains('gear')).toBe(true);
    expect(children[1].tagName.toLowerCase()).toBe('app-install-hint');
    expect(children[1].querySelector('.install-chip')).toBeTruthy();
    expect(children[2].classList.contains('wheel-link')).toBe(true);

    // The visible bar reserves bottom space so it never covers the last links.
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('.home') as HTMLElement).classList).toContain(
      'install-bar-visible',
    );
  });
});
