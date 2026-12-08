import { Component, OnInit, output, signal } from '@angular/core';

const DISMISS_KEY = 'ta7ady-install-dismissed';

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'other';

// iOS Safari only installs through Share > Add to Home Screen and never fires
// the Chromium install event. iPadOS reports a desktop Mac UA, so the platform
// is checked too. Everything else branches on the install event Chromium
// exposes; touch points separate Android phones from desktop Chromium.
export function detectInstallPlatform(nav: Navigator = navigator): InstallPlatform {
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || nav.platform === 'iPad') return 'ios';
  if ('onbeforeinstallprompt' in window) {
    return nav.maxTouchPoints > 0 ? 'android' : 'desktop';
  }
  return 'other';
}

// Installed means launched from the home-screen icon: Chromium reports it via
// display-mode, iOS via navigator.standalone. matchMedia is guarded because
// jsdom (tests) does not implement it.
export function isInstalledApp(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const matches =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false;
  return iosStandalone || matches;
}

function isBarDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) !== null;
  } catch {
    return false; // private mode: behave like a first visit
  }
}

// Header install chip, one-time bottom bar and the Arabic instruction sheet.
@Component({
  selector: 'app-install-hint',
  standalone: true,
  templateUrl: './install-hint.component.html',
  styleUrl: './install-hint.component.scss',
})
export class InstallHintComponent implements OnInit {
  readonly installed = isInstalledApp();
  readonly platform = detectInstallPlatform();
  readonly barVisible = signal(!this.installed && !isBarDismissed());
  readonly sheetOpen = signal(false);
  readonly barVisibility = output<boolean>();

  readonly steps: Record<InstallPlatform, string> = {
    android: 'من قائمة المتصفح (⋮) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
    ios: 'من زر المشاركة في سفاري اختر «إضافة إلى الشاشة الرئيسية».',
    desktop: 'من أيقونة التثبيت في شريط العنوان.',
    other: 'المتصفح ده ما بيدعم تثبيت التطبيق.',
  };

  ngOnInit(): void {
    // The host reserves space for the fixed bar while it is on screen.
    this.barVisibility.emit(this.barVisible());
  }

  openSheet(): void {
    this.sheetOpen.set(true);
  }

  closeSheet(): void {
    this.sheetOpen.set(false);
  }

  dismissBar(): void {
    this.barVisible.set(false);
    this.barVisibility.emit(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* private mode: ignore */
    }
  }
}
