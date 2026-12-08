import { Component, ElementRef, signal, viewChild } from '@angular/core';

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'other';

// iOS Safari only installs through Share > Add to Home Screen and never fires
// the Chromium install event. iPadOS 13+ reports a desktop Mac user agent, so a
// touch-capable "Mac" is treated as an iPad. Everything else branches on the
// install event Chromium exposes; the Android user agent (not touch points,
// which touch-enabled Windows and ChromeOS desktops also report) picks the
// Android menu, and the rest are desktop Chromium.
export function detectInstallPlatform(nav: Navigator = navigator): InstallPlatform {
  const isIpad = nav.platform === 'iPad' || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || isIpad) return 'ios';
  if ('onbeforeinstallprompt' in window) {
    return /Android/i.test(nav.userAgent) ? 'android' : 'desktop';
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

// Header install chip and the Arabic instruction sheet.
@Component({
  selector: 'app-install-hint',
  standalone: true,
  templateUrl: './install-hint.component.html',
  styleUrl: './install-hint.component.scss',
})
export class InstallHintComponent {
  readonly installed = isInstalledApp();
  readonly platform = detectInstallPlatform();
  readonly sheetOpen = signal(false);

  private readonly chip = viewChild<ElementRef<HTMLButtonElement>>('chip');
  private readonly sheet = viewChild<ElementRef<HTMLElement>>('sheet');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');

  readonly steps: Record<InstallPlatform, string> = {
    android: 'من قائمة المتصفح (⋮) اختر «تثبيت التطبيق» أو «إنشاء اختصار».',
    ios: 'من زر المشاركة في سفاري اختر «إضافة إلى الشاشة الرئيسية».',
    desktop: 'اضغط أيقونة التثبيت في شريط العنوان.',
    other: 'المتصفح ده مبيدعمش تثبيت الموقع كتطبيق.',
  };

  openSheet(): void {
    this.sheetOpen.set(true);
    // The sheet renders on the next change detection pass; focus it after.
    setTimeout(() => this.closeButton()?.nativeElement.focus());
  }

  closeSheet(): void {
    if (!this.sheetOpen()) return;
    this.sheetOpen.set(false);
    setTimeout(() => this.chip()?.nativeElement.focus());
  }

  // The sheet is a modal dialog, so keyboard focus must stay inside it:
  // Escape closes it and Tab cycles through its own controls instead of
  // reaching the page behind.
  onSheetKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeSheet();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(
      this.sheet()?.nativeElement.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
