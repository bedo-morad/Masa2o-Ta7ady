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

  it('shows a dismissible Arabic backend wake-up notice', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const notice = root.querySelector('[role="note"]') as HTMLElement | null;

    expect(notice).not.toBeNull();
    expect(notice?.textContent?.trim()).toBeTruthy();
    (
      notice?.querySelector('button[aria-label="إغلاق التنبيه"]') as HTMLButtonElement | null
    )?.click();
    fixture.detectChanges();

    expect(root.querySelector('[role="note"]')).toBeNull();
  });

  it('opens the settings modal from the gear button', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.gear') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-settings-modal')).toBeTruthy();
  });
});
