/**
 * Canonical, typed, JSON-serializable template model.
 * This is the single source of truth for the entire application.
 * Canvas rendering, code editing, AI proposals, history, and persistence
 * all read from and write to this model via the edit-command pipeline
 * (see src/validation/commitPipeline.ts).
 */

export type Viewport = 'desktop' | 'tablet' | 'mobile';
export type EditScope = 'all' | Viewport;

export type ElementType =
  | 'navbar'
  | 'brand'
  | 'navLink'
  | 'heading'
  | 'paragraph'
  | 'button'
  | 'card'
  | 'section'
  | 'footer';

/** The set of properties that are ever editable on an element.
 *  Used both by the UI and by the AI safety validator to determine
 *  "allowed fields" for a given proposal. */
export interface ElementProperties {
  content?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  backgroundColor?: string;
  width?: string;
  height?: string;
  padding?: string;
  order?: number;
  href?: string;
  align?: 'left' | 'center' | 'right';
}

export type PropertyKey = keyof ElementProperties;

export const EDITABLE_PROPERTY_KEYS: PropertyKey[] = [
  'content',
  'fontSize',
  'fontWeight',
  'color',
  'backgroundColor',
  'width',
  'height',
  'padding',
  'order',
  'href',
  'align',
];

export interface TemplateElement {
  id: string;
  type: ElementType;
  /** Parent element id, or null for top-level elements. Used for order/structure. */
  parentId: string | null;
  /** Values that apply to every viewport unless overridden. */
  base: ElementProperties;
  /** Per-viewport overrides. Only present keys override `base` for that viewport. */
  overrides: {
    desktop: Partial<ElementProperties>;
    tablet: Partial<ElementProperties>;
    mobile: Partial<ElementProperties>;
  };
  /** Monotonically increasing per-element revision counter, used for optimistic-lock
   *  style staleness checks on edit commands. */
  revision: number;
}

export interface Template {
  templateId: string;
  name: string;
  /** Ordered list of top-level element ids (root layout order). */
  rootOrder: string[];
  elements: Record<string, TemplateElement>;
  /** Global template revision, bumped on every committed change. */
  revision: number;
}

export type EditSource = 'canvas' | 'code' | 'ai' | 'restore' | 'system';

/** A single, typed, self-describing edit command. Canvas, code, and AI
 *  edits all construct one of these and pass it through the same
 *  validate -> commit pipeline (src/validation/commitPipeline.ts). */
export interface EditCommand {
  source: EditSource;
  targetIds: string[];
  scope: EditScope;
  /** The base template revision this command was computed against.
   *  Used to detect stale commands (e.g. an AI proposal generated
   *  against an older revision than what's now current). */
  baseRevision: number;
  /** Property changes to apply, per target element id. */
  changes: Record<string, Partial<ElementProperties>>;
}

export type ValidationErrorCode =
  | 'unknown_element'
  | 'invalid_property'
  | 'forbidden_property'
  | 'stale_revision'
  | 'target_not_selected'
  | 'viewport_mismatch'
  | 'invalid_payload'
  | 'invalid_json';

export interface ValidationResult {
  valid: boolean;
  errors: { code: ValidationErrorCode; message: string; elementId?: string }[];
}

/** One entry in the element+viewport-scoped revision history. */
export interface HistoryEntry {
  id: string;
  elementId: string;
  scope: EditScope;
  source: EditSource;
  before: Partial<ElementProperties>;
  after: Partial<ElementProperties>;
  timestamp: number;
}

/** An AI-proposed change to a single element, pending review. */
export interface ProposedElementChange {
  elementId: string;
  scope: EditScope;
  before: Partial<ElementProperties>;
  after: Partial<ElementProperties>;
  changedFields: PropertyKey[];
  status: 'pending' | 'accepted' | 'rejected' | 'invalid';
  invalidReason?: string;
}

export interface AIProposal {
  id: string;
  instruction: string;
  scope: EditScope;
  requestedElementIds: string[];
  baseRevision: number;
  changes: ProposedElementChange[];
  /** Set when the whole request failed validation before producing any proposals
   *  (e.g. instruction targets an unselected element). */
  failure?: string;
}
