# Product Notes

## Primary user and job

A small-business owner (non-technical) adapting an existing one-page website. Their job: make
substantial visual/structural changes manually, use a text-driven AI demo for selected
elements, keep desktop/tablet/mobile layouts safe from accidental cross-breakage, approve what
changes before it's applied, and restore a single element without disturbing the rest of the
page.

**Definition of a safe completed edit**: a change that (a) only affects the element(s) the
user explicitly selected, (b) only affects the viewport scope the user explicitly chose, (c)
is visible to the user before it's final (for AI) or immediately reflected (for manual/code),
and (d) is independently recoverable without rolling back unrelated work.

## Core definitions

- **Element**: one node in `Template.elements`, identified by a stable string id that never
  changes across edits, viewports, or sessions. A separate, purely presentational label map
  (`model/labels.ts`) shows human-readable names ("Heading" instead of `hero-heading`) in the
  Layers panel, Inspector, AI proposal review, and History — but selection, edit commands, and
  history entries always operate on the underlying stable id, never the label.
- **Group selection**: a set of independent element ids (`selectedIds` in the store). Each
  member is validated and committed independently — accepting/rejecting one never implies a
  decision about another.
- **Committed step**: one call to `commit()` in `commitPipeline.ts` — one validated
  `EditCommand` applied atomically across all its targets, producing one or more `HistoryEntry`
  records. Nothing is "half committed"; validation happens before any state mutation.
- **Viewport scope**: `all | desktop | tablet | mobile`. `all` writes to an element's shared
  `base` properties; a specific viewport writes only to that viewport's `overrides` map.
- **Editable property boundary**: the fixed set in `EDITABLE_PROPERTY_KEYS` (content, fontSize,
  fontWeight, color, backgroundColor, width, height, padding, order, href, align). Manual and
  code edits may touch any of these; AI edits are further restricted to `AI_ALLOWED_FIELDS`
  (excludes `order` and `href` — see "AI safety rules" below).

## Canvas/code shared state, responsive resolution

Canvas and code editing both construct an `EditCommand` and call the same `commit()` function —
there is no separate canvas-only state that can drift from the model. The code editor shows a
JSON view of the currently selected element's `base` (or the relevant override, depending on
edit scope) and validates JSON syntax before allowing a commit.

Resolution order: `resolvedValue = viewportOverride[property] ?? base[property]`. A change made
with scope = "Mobile" only ever writes into `overrides.mobile`; it can never affect
`overrides.desktop`, `overrides.tablet`, or `base`.

## AI safety rules

An AI proposal may only:
1. Target element ids that were in `selectedIds` at the moment the proposal was requested
   (`requestedElementIds`, re-validated against selection at accept time).
2. Modify fields in `AI_ALLOWED_FIELDS` — a conservative subset that excludes `order` (too
   structural for a text-instruction demo) and `href` (navigation shouldn't move on a style/
   content instruction).
3. Write to the viewport scope that was active when the proposal was requested.

All three rules are enforced twice: once heuristically inside the scenario engine when it
builds the proposal, and again, independently, inside `validateCommand()` when the user accepts
an individual element — so even a bug in the scenario engine can't let an invalid change reach
canonical state.

**Invalid/stale output handling**: if an instruction doesn't match any known scenario for an
element, that element's proposal is marked `invalid` with a human-readable reason and shows no
Accept button. If the template has changed since the proposal was generated (stale
`baseRevision`), acceptance is rejected by the commit pipeline and the element is marked
invalid with the validation error surfaced in the UI.

## Review, partial acceptance, recovery policy

Every element in a multi-element AI proposal is reviewed and accepted/rejected independently —
accepting `hero-heading` has no effect on the pending status of `hero-description` in the same
proposal. Rejected elements never touch canonical state. Nothing changes until at least one
element is explicitly accepted.

Recovery restores one element's value for one viewport scope from a chosen history entry. This
is implemented as a **new commit** (source = `restore`), not a rollback of shared history — so
restoring an old value for `hero-heading` never touches `hero-description`, and restoring a
mobile override never touches desktop/tablet.

## Code editor resilience

The code editor uses Monaco (as the assignment expects), but Monaco is normally fetched from a
CDN at runtime by the `@monaco-editor/react` package. During browser-based verification of this
build, that CDN fetch failed in the sandboxed test environment and the editor hung on
"Loading…" indefinitely. Since the code-editing journey is a required part of the assignment
and a reviewer's own network could plausibly have similar restrictions, the panel now gives
Monaco a short window to load and falls back to a plain `<textarea>` with identical JSON
validate/commit behavior if it doesn't. This was a genuine bug found and fixed through actual
browser testing, not a hypothetical.

## Added capability: Before/After Preview

Every AI proposal element shows its resolved "before" and "after" property values side by side
(see `AIPanel.tsx`) before the user accepts or rejects, rather than only a text description of
the instruction. **Why**: the assignment identifies "AI proposal is a proposal, never an
automatic overwrite" as a core safety property — but a proposal you can't clearly evaluate is
functionally the same as an automatic overwrite for a non-technical user who just clicks
Accept without understanding what changed. Showing concrete before/after values (not just the
instruction text) closes that gap.

**How I'd test it**: an A/B where one group sees only the instruction + Accept/Reject, and
another sees before/after values + Accept/Reject; measure rejection rate and post-accept
"undo/restore" rate. If before/after reduces the restore rate meaningfully, it's doing its job
of letting people make an informed decision the first time.

## Cuts and assumptions

- Drag-marquee selection was cut in favor of additive click-selection (spec allows either).
- Full custom keyboard roving-tabindex navigation was cut in favor of native tab order plus
  Enter/Space activation on canvas elements.
- The canvas renderer is a fixed component tree for the one seeded template rather than a fully
  generic recursive renderer — appropriate for one template with ~17 known elements, not for
  arbitrary user-uploaded templates.
- Assumed "editable property boundary" should be a closed, shared enum rather than
  per-element-type dynamic schemas, to keep validation simple and centralized.

## Next three improvements, in priority order

1. **Generic recursive canvas renderer** driven by `rootOrder`/`parentId`, so a second template
   could be swapped in without touching `Canvas.tsx`.
2. **Global undo/redo** (not just per-element restore) for faster iteration during manual
   editing sessions.
3. **Richer AI scenario coverage** (more instruction patterns per category, and multi-property
   proposals per instruction) while keeping the engine deterministic and rule-based.
