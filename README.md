# Scoped AI Template Editor

A browser-based website builder prototype built for the "Scoped AI Template Editor" hiring
exercise. A non-technical business owner can edit a responsive one-page template through a
canvas or a JSON code surface, request a **deterministic** AI demo edit scoped to their
selection and viewport, review before/after proposals, accept or reject each element
independently, and recover any prior element/viewport revision without touching unrelated work.

## Setup

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run test     # vitest run (22 tests)
```

Node 18+ recommended (built and tested on Node 22).

## Chosen template

An original one-page SaaS landing page ("Ridgeline") authored specifically for this
assignment — navbar, hero, three feature cards, CTA, footer. Not sourced from a third-party
template or theme.

## Demo flow

1. Click **Heading** in the Layers panel (or on the canvas).
2. Edit its content or font size in the **Inspector** — a manual/canvas edit, committed
   immediately and recorded in **History**.
3. In the Inspector, switch **Edit scope** to "Mobile" and change font size again — this only
   overrides the mobile view. Switch the top-bar viewport to Desktop/Tablet to confirm they're
   unaffected.
4. Select **Description** and, holding Shift, also click **Primary Button** (additive
   multi-select — both show terracotta outlines and labels on the canvas). Open the **AI Edit**
   tab, click the "Multi-element edit" example, **Generate proposal**. Accept the Description
   change and Reject the Primary Button change — the canvas reflects only the accepted change.
5. Try the failure example: select only Heading, use "Change the footer even though it is not
   selected." — the proposal reports a validation failure and nothing changes.
6. Open the **History** tab and **Restore** an earlier revision — only that element/viewport
   reverts; everything else is untouched.
7. Refresh the browser — the template and history persist (localStorage), verified.
8. Use **Reset template** in the top bar (with confirmation) to return to the initial state —
   verified to also update persisted storage, not just in-memory state.

### Deterministic AI examples (see `src/ai/scenarioEngine.ts`)

| Category | Example instruction |
|---|---|
| Content rewrite | "Rewrite the hero heading to focus on small businesses." |
| Style change | "Make the primary button blue." |
| Move/resize/reorder | "Move the primary button lower." |
| One-viewport responsive | "Make the hero heading smaller on mobile." (use Edit scope = Mobile) |
| Multi-element edit | Select multiple hero elements, "Make the selected hero elements more compact." |
| Safe failure | "Change the footer even though it is not selected." (with footer not selected) |

The engine is a pure keyword→proposal lookup (`pickChanges` in `scenarioEngine.ts`) — no
network calls, no randomness. Same instruction + same selection + same template state always
produces the same proposal.

## Architecture

```
src/
  model/            Canonical TypeScript types, initial seed template, display labels
  responsive/        Base + per-viewport override resolution
  validation/         validateCommand.ts (rules), commitPipeline.ts (single commit boundary)
  ai/                 Deterministic scenario engine
  store/              Zustand store — canonical state, selection, persistence
  components/
    canvas/           Live-rendered template preview + selection (JS-driven responsive layout)
    editor/           Inspector, AI panel, history panel, layers panel, top bar controls
    codeEditor/        Code editing surface (Monaco with plain-textarea fallback)
    layout/            Top bar, viewport switcher, scope switcher
  tests/              Vitest suite (22 tests)
```

**Single source of truth**: `Template` (see `model/types.ts`) — a typed, JSON-serializable
object of `elements` keyed by stable id, each with `base` properties and per-viewport
`overrides`. Canvas, code editor, and AI proposals never mutate this directly; they all
construct an `EditCommand` and pass it to `commit()` in `validation/commitPipeline.ts`, which
validates first (`validateCommand.ts`) and only then applies changes atomically. This is the
"commit boundary" referenced in `PRODUCT_NOTES.md`.

**Display labels are separate from the model.** `model/labels.ts` maps stable ids (e.g.
`hero-heading`) to human-readable names (e.g. "Heading") purely for the Layers/Inspector/AI/
History UI. Selection, commands, and history always use the underlying stable id — the label
map can never affect correctness.

**Responsive resolution**: `resolveElementProperties(element, viewport)` returns
`{ ...base, ...overrides[viewport] }` — an override on one viewport can never leak into
another, and unset properties fall back to `base`.

**Responsive preview rendering**: the feature-card grid and hero/nav layout are driven by the
simulated `activeViewport` in JavaScript (`FEATURE_COLUMNS` in `Canvas.tsx`), not by CSS media
queries like Tailwind's `md:`/`lg:` prefixes. This was a deliberate fix: media queries respond
to the *real* browser viewport, not the *simulated* preview container, so a 375px-wide preview
box sitting inside a normal 1400px-wide browser window would still trigger desktop breakpoints
and squeeze a 3-column grid into 375px — producing word-by-word text wrapping. Verified in an
actual browser (Chromium via Playwright) that the mobile preview now renders a genuine single-
column layout with natural text wrapping regardless of the real browser window width.

**AI safety**: the scenario engine only ever proposes changes for elements passed in as
`selectedIds`, and only for fields in `AI_ALLOWED_FIELDS` (a subset of all editable fields that
excludes structural ones like `href`). The commit pipeline independently re-validates this —
even a buggy proposal can never reach canonical state outside the selection/scope it was
generated for. Verified with both automated tests and live browser interaction (partial
multi-element accept/reject).

**Code editor resilience**: `@monaco-editor/react` fetches the Monaco editor from a CDN at
runtime by default. In a network-restricted environment that fetch can fail or hang silently.
`CodeEditorPanel.tsx` gives Monaco a 4-second window to load; if it doesn't, the panel falls
back to a plain `<textarea>` with the identical JSON validate/commit flow, so the code-editing
requirement is met either way. This was discovered and fixed after live browser testing showed
Monaco failing to load in this sandboxed build environment — the underlying cause (CDN
dependency) would also affect any reviewer's environment with restricted egress, so the fix is
kept rather than treated as a one-off sandbox quirk.

## Requirement mapping

| Requirement | Implementation | Files | Verification |
|---|---|---|---|
| Typed, serializable model, single source of truth | `Template`/`TemplateElement` types | `model/types.ts` | build (tsc), tests |
| Stable element IDs, not DOM/CSS inferred | Selection stored as string ids in Zustand | `store/useEditorStore.ts` | tests (selection.test.ts), browser |
| Canvas + code + AI share one commit pipeline | `commit()` | `validation/commitPipeline.ts` | test, browser |
| Desktop/tablet/mobile previews, explicit resolution order | `resolveElementProperties` | `responsive/resolve.ts` | tests, browser screenshots at 1440/1280/768/375 |
| Selection (click + shift-click multi-select), keyboard operable | `ElementBox`/layer buttons, `tabIndex`, `onKeyDown` | `components/canvas/Canvas.tsx`, `SelectionPanel.tsx` | tests, browser (keyboard Enter verified) |
| Manual editing (content/style/etc.) | Inspector → `applyManualEdit` | `components/editor/PropertiesPanel.tsx` | browser |
| Code editing, invalid input safe | `applyCodeEdit` + Monaco/textarea fallback | `components/codeEditor/CodeEditorPanel.tsx`, `store/useEditorStore.ts` | test, browser (valid + invalid JSON) |
| Viewport edit scope (All/Desktop/Tablet/Mobile) | `editScope` in store, Inspector scope selector | `store/useEditorStore.ts` | test, browser (mobile-only edit verified isolated) |
| Deterministic AI demo, 5 scenario categories + failure case | `generateProposal` | `ai/scenarioEngine.ts` | test, browser |
| AI selection/field/viewport safety | `validateCommand` + `AI_ALLOWED_FIELDS` | `validation/validateCommand.ts` | tests |
| Per-element independent accept/reject | `acceptProposalElement`/`rejectProposalElement` | `store/useEditorStore.ts`, `AIPanel.tsx` | test (partial acceptance), browser |
| Element+viewport history, independent recovery | `HistoryEntry`, `restoreFromHistory` | `validation/commitPipeline.ts`, `HistoryPanel.tsx` | tests, browser (restore isolation verified) |
| Persistence + reset | localStorage in store | `store/useEditorStore.ts` | tests (real edit→persist→rehydrate, reset-clears-persistence), browser refresh |
| Automated tests for above | 22 tests | `tests/*.test.ts` | `npm run test` |
| Accessibility (labels, keyboard, focus) | Semantic buttons, `aria-*`, `focus-visible` rings | throughout `components/` | browser audit: 0 unlabeled buttons/inputs, keyboard selection confirmed, visible focus ring confirmed |

## Testing

`npm run test` runs 22 focused Vitest tests:
- **Selection** (5): single select, additive multi-select, deselection, stable-id independence from edits.
- **Commit pipeline / AI safety** (16): unselected-target rejection, forbidden-field rejection, viewport-scope isolation, canvas/code state consistency, mobile-override isolation, history creation/restoration and isolation, invalid-code safety, stale-revision rejection, unknown-id rejection, partial multi-element accept/reject, reset.
- **Persistence** (2): a real edit→persist→simulated-reload→verify test (not just calling the seed function twice), and a reset-clears-persisted-state test.

All 22 passing as of this submission.

## Manual browser verification performed

Using headless Chromium (Playwright) against the actual dev server, not just assumptions from
code:
- Screenshotted and inspected the app at 1440px, 1280px, 768px, and 375px.
- Confirmed **zero horizontal overflow** at all four sizes (`scrollWidth === clientWidth`).
- Confirmed the mobile preview renders a genuine single-column feature grid with natural text
  wrapping — including specifically with the *real browser window* at 1200px+ while the
  simulated preview viewport was set to Mobile, which is exactly the scenario that broke
  before the fix.
- Exercised select → multi-select → manual edit → mobile-scoped edit → AI proposal → partial
  accept/reject → failure example → code edit (valid and invalid) → history → restore →
  browser refresh → reset → refresh-after-reset, and confirmed each step's effect on the
  actual rendered DOM.
- Confirmed zero unexpected console errors during normal interaction (the only console errors
  observed are Monaco's own CDN fetch failure in this sandboxed environment, which the app
  handles via the textarea fallback described above).
- Audited accessibility: 0 buttons without an accessible name, 0 form inputs without a label,
  keyboard-only selection confirmed on both Layers items and canvas elements, visible
  focus-visible ring confirmed on interactive controls.

## Deployment

No backend, no environment variables, no secrets. `npm run build` produces a static `dist/`
folder deployable to any static host (Vercel, Netlify, GitHub Pages).

## Trade-offs and known limitations

- **Selection**: click and additive shift/ctrl/cmd-click are implemented; drag-marquee
  selection is not (the spec allows either).
- **Code editor**: uses Monaco when it can load from its CDN, falling back to a plain textarea
  with identical validation/commit behavior after a 4-second timeout. This guarantees the
  feature works in restricted-network environments at the cost of a less rich editing
  experience (no syntax highlighting) in that fallback case.
- **Canvas layout**: the template is rendered with a fixed component tree (`Canvas.tsx`)
  rather than a fully generic recursive renderer over `rootOrder`/`parentId` — sufficient for
  one template with ~17 elements, but wouldn't scale to arbitrary templates without a rewrite.
- **`order`/`href` fields**: supported in the data model and manual editing, but excluded from
  AI's allowed fields as a deliberate safety choice — see `PRODUCT_NOTES.md`.
- **No global undo/redo shortcut**: history exists and is restorable per-element, but there's
  no single "undo last action" keyboard shortcut in the top bar.
- **A handful of narrowly-scoped `any` casts** exist where the code reads/writes a dynamic
  property key on a typed object (e.g. `(resolved as any)[key]` in `PropertiesPanel.tsx`) —
  these never bypass validation, since the commit pipeline re-validates every field
  independently regardless of how the UI constructed the command.
