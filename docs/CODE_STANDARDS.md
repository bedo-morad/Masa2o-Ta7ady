# CODE_STANDARDS.md — how V4+ code must read (enforced on agents + humans)

V4 is the first PR held to this bar. Subagents and future work follow it verbatim.
Goal: no spaghetti, no duplicates, files a phone-referee project can maintain.

## 1. No duplication — extract, don't copy

- One implementation per concept. Attribution, strike-tracker, audit strip, bulk
  preview, `page(pool)`/`del(pool,id)`, timer wiring, count selector, Google-search
  icon, redraw/dice: each lives once in `shared/` or a generic service.
- New pages reuse `shared/attribution` + `shared/strike-tracker` with inputs
  (`points`, `mode`, `eliminationThreshold`) — never copy-paste Top-10/Score-sheet logic.
- Backend: reuse `BulkHelper<T>` + `BulkAdminController` + DTO records. No
  `Map<String,Object>` + `toString()` casts, no per-pool `bulk()` copies.
- If you touch an old file only to migrate it onto shared, keep the diff minimal and
  behaviour-identical (tests stay green).

## 2. Small readable files

- Treat ~200 lines per `.ts` / `.java` / `.html` as a review prompt, not a hard limit.
  Split by cohesive responsibility: child components, pure helper functions, pipes,
  presenters. One file = one job, reads top-down.
- No logic in templates beyond `*if`/`*for` + bindings + event forwarding. No nested
  ternaries, no multi-line expressions in HTML.
- No `any` (frontend) / raw `Object` maps (backend). Name every shape (interface/DTO/record).
  The only exception to the backend raw-map prohibitions above is an isolated,
  tested legacy request-compatibility boundary required by an approved ticket
  (such as #28), when typed mapping cannot preserve accepted scalar/list coercions,
  alias precedence, wrong/missing-field handling, and response statuses. Keep that
  parsing contained at the boundary; this does not permit raw maps in domain logic
  or new endpoints. The general prohibition on map-and-`toString()` parsing remains
  in force everywhere outside that approved compatibility boundary.
- Early returns over nesting. Max 3 levels of indentation; extract the rest.

## 3. Frontend architecture (Angular 22, zoneless + signals)

- `provideZonelessChangeDetection()`: all view state is signals (`signal`, `computed`,
  `model`). Plain-property mutation that must re-render is a bug.
- Loads via `httpResource` (reactive to signals, `.reload()` for redraws); mutations via
  `ApiService` + `firstValueFrom`. No manual subscriptions without `takeUntilDestroyed`.
- Standalone 4-file components (`.ts` + `.html` + `.scss` + `.spec.ts`). A component that
  owns math, state transitions, or other behaviour ships a spec covering it
  (attribution, strikes, audit). A component may omit a local spec only when it is a
  trivial wrapper/presentational renderer with no state or rules of its own, or when a
  surviving twin/integration spec already covers its rendered behaviour — never add a
  mount-only spec just to satisfy the four-file shape (see the §6 testing rubric).
  Narrow exception: stateless Manage editor renderers that only bind inputs and
  forward form actions may reuse the existing rendered Manage integration specs
  instead of adding duplicate local specs. Those specs must exercise the actual
  renderer bindings and relevant add/edit, validation, cancellation, and failure
  behavior. They may omit local SCSS when all their styling is deliberately owned
  by the shared Manage style layer (`manage/styles/manage.scss` and its partials).
  Do not add empty files to satisfy the four-file shape. If a renderer gains its
  own state, rules, or styles, add meaningful local coverage or SCSS as applicable.
- **One folder per child component.** Keep the main game component's four files at
  the game folder root. Put each game-owned child component's four files together
  inside a nested folder with the same component name (without `.component`). For
  example, `bank/bank.component.ts` coordinates
  `bank/bank-question-card/bank-question-card.component.{ts,html,scss,spec.ts}` and
  `bank/bank-chain-controls/bank-chain-controls.component.{ts,html,scss,spec.ts}`.
  Use descriptive names that explain the child's responsibility; do not scatter
  child files across the game root. Keep the child's template, styles, and tests
  local to that folder and update relative imports when moving it. Apply this
  layout to new and extracted components; do not move unrelated existing features
  merely to normalize folders. Truly repeated responsibilities belong in `shared/`
  with the same one-component-per-folder convention, not in another game's folder.
  The stateless Manage exception above changes only which files are required, not
  the exact component-named folder or co-location of the files it does own.
- `SettingsService` + `ThemeService` remain the only writers of settings/theme.
  New timers add a settings key (`anameen` 60s, `whopicture` 10s) + `timerKey` wiring.
- Arabic-only RTL UI. No English strings in templates. No rule-explainer text on play pages.
- Styling: CSS vars + theme tokens only. One authored motion max per page with
  `prefers-reduced-motion` off-ramp. `$frontend-design`: one signature element per new
  page, quiet disciplined chrome around it, responsive to 360px, visible focus.

## 4. Backend architecture (Spring Boot 4.1, Java 17)

- One controller/service/repo per pool, same validation spirit: trim, ≥3 chars
  (Ihbid answer non-empty), case-insensitive dedupe → 409, ordered-list lengths enforced
  (Ana Meen exactly 5 distinct clues; Who-picture exactly 11 distinct names + non-empty URL).
- Concrete Pool controllers use Lombok `@RequiredArgsConstructor` with final service
  and `AdminGate` fields for constructor injection; do not hand-write these constructors
  or use field/setter injection. Lombok cannot supply a parameterized `super(...)` call:
  keep `BulkAdminController` stateless and implement its protected `getAdmin()` hook
  with field-level `@Getter(AccessLevel.PROTECTED)` on the concrete controller's final
  gate field. The injected gate remains the shared Spring bean; inherited mappings and
  authorization checks stay in `BulkAdminController`, with no forwarding endpoints or
  duplicated checks. Do not add ineffective constructor annotations beside manual constructors.
- `GET ?count=` defaults/clamps per spec (`anameen` 3 / 1–10, `whopicture` 1 / 1–5);
  `/all` paged; POST schemas exactly per `AUTHORING.md`; PUT/DELETE admin-gated via
  `AdminGate` (no flag → 401/403). CORS allows PUT.
- New controller endpoints must return explicit `ResponseEntity<T>` types; adopt
  this for existing endpoints when refactoring them. Preserve deliberate status
  codes and serialized body contracts, including existing POST/DELETE success
  codes; do not change them merely to follow REST conventions.
- Tests per endpoint: validation, clamps/defaults, admin gates, order preservation.
  `mvn verify` green before landing.

## 5. Referee-first UX rules

- Referee = game master. Site assists, never enforces turns, locks, tiebreakers,
  winners, or auto-scoring beyond attribution deltas + BANK deltas.
- Scores may go negative everywhere. Manual ± always active. Keep audit entries for
  every auto-write (attribution/BANK); display-only trackers (strikes, cards, chains)
  stay out of the audit. Game pages do not display round-history summaries, past-round
  bank badges, or score audit strips. Keep the underlying history data, scoring,
  reversals, round state, and persistence intact; hiding history is a UI-only choice.
- Timers beep (Web Audio, no assets) and stop; they never auto-score, auto-eliminate,
  or auto-advance. Referee acts after timeout.

## 6. Refactoring quality goals

These owner priorities align with [IBM's code-quality guidance](https://www.ibm.com/think/topics/code-quality):
correctness, clarity, containment, and consistency. Working code alone is not the
quality bar; future changes should be understandable, testable, and contained.

- **Preserve behavior by default.** Structural refactors must not change how a game
  plays. Keep scoring amounts, caps, multipliers, reversals, audit entries, draw and
  turn flow, timers, randomization, persistence, and referee control unchanged unless
  a separate behavior change is explicitly approved.
- **Do not generalize rules from resemblance.** Before sharing code, compare the games
  and extract only the invariant they genuinely share. Keep game-specific scoring,
  team/player attribution, elimination thresholds, timer behavior, and other differing
  rules explicit where they belong.
- **Prioritize containment.** Keep related decisions and behavior together behind a
  clear interface, limit dependencies and cross-module leakage, and avoid pass-through
  modules that only move code around.
- **Split for cohesion, not a line-count target.** Break a large file into smaller
  pieces when it has distinct responsibilities or a clear UI ownership seam. Do not
  replace one large component with another or scatter one flow across tiny forwarding
  components just to satisfy a metric.
- **Prefer readable, maintainable, robust solutions over theoretical perfection.**
  Add abstractions, dependencies, or frameworks only when they solve demonstrated
  friction and make future changes safer or easier to contain.
- **Test behavior, not file shape.** Characterize existing behavior at the relevant
  public seams before moving under-tested logic. Keep tests focused on observable
  outcomes and preserve the current rules through each small refactoring slice.
- **Keep naming and ownership consistent.** Use the domain glossary and existing
  Angular conventions; make the owner of state and side effects obvious. Remove
  replaced implementations rather than leaving parallel sources of truth.

### Testing rubric (low-signal purge)

A test is low-signal when it passes (or fails noisily) without verifying meaningful
behaviour or a critical user flow — it checks surface-level or internal details
that stay green while the feature is broken. Delete tests that are mount-only /
truthiness checks (`expect(component).toBeTruthy()`), trivial wrapper or
presentational checks, copy/styling/DOM-order/class pins, mock mirrors,
duplicates with a surviving twin, redundant `.each` rows, exotic inputs, or
cosmetic edges. Assertions should drive real interactions (clicks, input,
submit) and assert rendered or accessible outcomes (visible text, scores,
`aria-pressed`/`aria-selected`, disabled state, wire payloads at the HTTP seam),
not signal reads, method round-trips, or CSS class names alone.

- Positive example: a Manage form test that fills the rendered inputs, submits,
  and asserts the per-pool payload sent to the API plus the visible success
  toast — it fails if the template binding or payload shape breaks.
- Negative example: `it('creates', () => expect(component).toBeTruthy())` — it
  stays green even if every button, binding, and rule in the template is broken.

**Protected sole guards — never delete:** a test that is the only coverage of a
realistic bug must stay (rewritten to the rendered layer if needed). Protected
classes are scoring rules and reversals, audit-ledger invariants (sequence,
caps), persisted keys and fallbacks, backend wire payloads (page/size/sort,
per-pool add/edit/import payloads), admin auth boundaries (header present, no
credential when locked, 401 relock), draw/reroll/share error paths,
undo/no-side-effect rules, navigation bounds hit in normal play, install
platform classification core cases, double-placement existence, and alarm
pattern/gain identity. Deleting a sole guard is the one unforgivable cut; if a
proposed deletion would remove the only coverage of such a rule, restore the
test and call it out instead.

Review question for every new or surviving test: _"Name the realistic
production bug this catches — and is it the only test that would?"_

## 7. Quality gates (every commit)

- `mvn -B verify` (backend), `npx ng build` + `npx ng test --watch=false` (frontend),
  detector clean. No landing on red.
- Seeds: schema + lengths + NFC/diacritic dedupe + era/local mix report clean;
  25% sample reviewed before the remaining 75%. Agents build files only — owner imports.
- Commits: small, focused, conventional (`feat(v4-…)`, `fix(…)`, `seeds: …`, `docs: …`).
  One PR (`v4` → `master`) with spec-accurate body + verification counts.
