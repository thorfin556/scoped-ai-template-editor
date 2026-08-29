# AI Usage

> This file's structure is filled in. Replace the bracketed placeholders below with your own
> actual, redacted interactions before submitting — do not submit fabricated examples.

## Tools/models used

- [Tool/model name, e.g. "Claude in [your editor/CLI]"] — used for: [scaffolding the Vite/TS
  project structure, drafting the commit-pipeline/validation logic, writing the deterministic
  AI scenario engine, drafting the initial test suite, drafting documentation].

## Planning / product-framing interaction (redacted example)

> [Paste a short, redacted excerpt of a prompt where you and the AI worked out an ambiguous
> product decision the PDF left open — e.g. how to define the "commit boundary," which fields
> AI should be allowed to touch, or how restore-as-new-commit vs. rollback should work.]

## Implementation / debugging / test interaction (redacted example)

> [Paste a short, redacted excerpt of a prompt/response where you asked the AI to fix a bug,
> add a test, or debug a failing build/test — e.g. the initial JSX/TypeScript namespace error
> in Canvas.tsx, or a case where a store selector wasn't reactive.]

## One AI suggestion rejected or materially corrected

- **Suggestion**: [what was originally suggested]
- **Why rejected/corrected**: [your reasoning]
- **Resulting change**: [what you did instead]

(Concrete examples from this build, for reference — replace with your own if you want a
different one, or keep these if they're accurate to how you worked:
1. An early draft of `Canvas.tsx` read elements directly via `useEditorStore.getState()` inside
   JSX instead of a reactive selector — this would have meant the canvas never re-rendered on
   edits. Corrected by giving every rendered element its own
   `useEditorStore(s => s.template.elements[id])` selector.
2. The responsive feature-card grid initially used Tailwind's `md:grid-cols-3` to switch column
   counts. This looked correct in code review but was wrong: browser-based verification showed
   that Tailwind's responsive prefixes respond to the *real* browser viewport width, not the
   *simulated* preview container width — so a 375px mobile preview sitting inside a normal-width
   browser window still rendered 3 columns, squeezing text into unreadably narrow cards. This
   was only caught by actually loading the app in a browser and inspecting the mobile preview,
   not by reading the code or running the test suite. Fixed by driving column count from the
   simulated `activeViewport` state in JavaScript instead of CSS media queries.
3. An attempt to bundle Monaco's editor locally (to remove its CDN dependency) using
   `?worker`-suffixed imports broke the production build with a Rolldown module-resolution
   error that wasn't straightforward to fix within the time available. Rather than leave the
   build broken, this was reverted in favor of a safer fix: keep the CDN-loading behavior, but
   add a load timeout with a fallback to a plain-textarea JSON editor, so the required
   code-editing functionality is guaranteed to work even when Monaco's CDN fetch fails.)

## How generated code was verified

- Commands run: `npm run build` (tsc + vite build), `npm run test` (vitest, 22 tests covering
  selection behavior, all AI safety rules, canvas/code/AI state consistency, viewport
  isolation, independent history recovery, invalid-input safety, a real edit→persist→
  simulated-reload→verify scenario, and reset-clears-persistence).
- Manual scenarios exercised **in an actual headless Chromium browser** (not just assumed from
  code): select single/multi element via canvas and via Layers panel, manual edit, mobile-only
  scoped edit (verified desktop/tablet values were unaffected), AI proposal generation, partial
  multi-element accept/reject (verified only the accepted element's canonical state changed),
  the safe-failure example, code editor valid/invalid JSON (both with Monaco and with the
  textarea fallback), history panel + restore (verified restoring one element left an unrelated
  element's separate edit untouched), browser refresh persistence, reset, and refresh-after-
  reset (verified reset itself persisted, not just an in-memory revert).
- Screenshotted and inspected the app at 1440px, 1280px, 768px, and 375px; confirmed no
  horizontal overflow at any size; specifically verified the mobile feature-card layout with the
  real browser window at 1200px+ while the simulated preview was set to Mobile — the exact
  scenario that had been broken.
- Ran an accessibility check via the DOM: confirmed 0 buttons without an accessible name, 0 form
  inputs without an associated label, keyboard-only selection (Tab + Enter) works on both Layers
  items and canvas elements, and a visible focus ring renders on interactive controls.
- Dependencies reviewed: zustand, @monaco-editor/react, lucide-react (runtime); tailwindcss v4,
  vitest, @testing-library/* (dev) — all mainstream, actively maintained packages. `playwright`
  was added temporarily as a dev dependency purely to perform this browser verification and was
  removed afterward — it is not part of the shipped application.
- Remaining uncertainty: keyboard navigation was verified for selection and generate/accept/
  reject/restore actions specifically, not exhaustively for every control in the app (e.g. the
  scope `<select>` dropdown's native keyboard behavior wasn't separately re-tested beyond
  confirming it has a proper label). Monaco's behavior in a genuinely unrestricted network
  (i.e. whether it loads within the 4-second timeout in a normal environment) wasn't verified
  here since this sandbox blocks the CDN outright — worth a quick check on your own machine.

## One limitation noticed in the AI workflow

[e.g. "The AI-drafted scenario engine initially conflated 'allowed fields for AI' with 'all
editable fields,' which would have been a real safety hole if not caught by the dedicated
AI_ALLOWED_FIELDS test — worth writing the safety tests before trusting the implementation."
Another real one from this build: code that looked plausible and passed `npm run build` and
`npm run test` still had a genuine, user-facing bug (the mobile CSS breakpoint issue) that only
surfaced under actual browser inspection — tests and type-checking are necessary but not
sufficient for verifying visual/responsive behavior.]

## What I'd do differently next time

[Your honest answer — e.g. write the AI-safety tests first as a spec before implementing the
scenario engine, rather than after. Also worth considering: get browser screenshots earlier in
the process rather than treating "build passes, tests pass" as sufficient signal that a visual
feature actually works.]
