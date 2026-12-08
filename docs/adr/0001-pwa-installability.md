# ADR 0001: PWA installability

- **Status:** Accepted
- **Date:** 2026-12-08
- **Issue:** #60 "Make the app installable (PWA)"

## Context

The app is an Angular SPA served as static files. Its main user is the
**Referee** (game master) holding a phone during a challenge, so launching from a
home-screen icon like an app is a real usability gain, not a decoration.

Installability is not offline support. A manifest lets the browser install the app
and launch it in its own window; it does not make the app work without a network.
Android/Chromium and iOS Safari also behave very differently: Chromium can show an
install prompt and exposes `beforeinstallprompt`, while iOS has no install prompt
or API at all - only Share -> Add to Home Screen - and relies on `apple-touch-icon`
/ `apple-mobile-web-app-*` tags instead of the manifest.

## Decision

1. **Installability only.** Ship a web app manifest with `display: standalone`;
   no service worker and no offline support. Offline would require caching the
   question pool and a refresh/staleness policy, which is a separate product
   decision.
2. **Manifest.** `name` and `short_name` are "مسائو تحدي"; `id`, `start_url` and
   `scope` are `/`; `lang` is `ar` and `dir` is `rtl`. `theme_color` and
   `background_color` are `#0b1220`, matching the lapis theme, the real first-run
   default. Icons: 192 and 512 `any`, 512 `maskable`, a 180 `apple-touch` and a
   48 favicon.
3. **Icons.** They are derived from the glossy soccer-ball/question-mark mark,
   flattened to a full-bleed opaque square. The source has transparent margins and
   a rounded tile, which launchers would composite badly. The mark stays within
   Android's maskable safe zone.
4. **iOS.** Add `apple-mobile-web-app-capable`, a `black-translucent` status bar,
   `viewport-fit=cover`, and physical `env(safe-area-inset-*)` padding - never
   logical properties, because the UI is RTL.
5. **Discovery.** A persistent header chip opens a short Arabic instruction
   sheet (Android, iOS, desktop). It is hidden when the app already runs
   standalone. A one-time dismissible bottom bar was tried and removed: it
   overlays the game grid and duplicates the chip.
6. **Verification.** A post-build CI script asserts the built manifest link,
   required members and icon files. The standalone window and iOS behaviour are
   verified manually on real devices.

## Consequences

Positive: the app launches like an app in its own window, gains home-screen
presence, and has no cache or stale-service-worker class of bugs.

Negative and limits:

- No offline support; the app still needs a network connection.
- iOS installation needs manual Share -> Add to Home Screen steps.
- In-app browsers such as WhatsApp or Instagram cannot install at all - follow-up.
- Firefox desktop cannot install.
- The installed iOS app still lacks vibration.

## Alternatives considered

- **Service worker + offline now** - rejected: it needs a question-pool cache and
  a staleness/refresh policy, a separate product decision.
- **A custom install button driven by `beforeinstallprompt`** - rejected:
  Chromium-only, and it would have to be hidden on iOS anyway.
- **Bottom bar only** - rejected: it is dismissible and overlays the game grid,
  so a persistent header chip keeps installation discoverable without covering
  controls.
- **Keeping the transparent icon** - rejected: launchers composite it badly
  against arbitrary backgrounds.
