/** Human-readable labels for stable element ids. The underlying model still
 *  uses raw ids everywhere (selection, commands, history) — this is display-
 *  only, kept separate so it never has to be kept in sync with anything the
 *  commit pipeline depends on. */
export const ELEMENT_LABELS: Record<string, string> = {
  navbar: 'Navbar',
  brand: 'Brand',
  'nav-link-pricing': 'Pricing',
  'nav-link-docs': 'Docs',
  hero: 'Hero',
  'hero-heading': 'Heading',
  'hero-description': 'Description',
  'hero-primary-button': 'Primary Button',
  'hero-secondary-button': 'Secondary Button',
  'feature-section': 'Features',
  'feature-1': 'Feature 1',
  'feature-2': 'Feature 2',
  'feature-3': 'Feature 3',
  cta: 'CTA',
  'cta-heading': 'CTA Heading',
  'cta-button': 'CTA Button',
  footer: 'Footer',
};

export function labelFor(id: string): string {
  return ELEMENT_LABELS[id] ?? id;
}

export interface LayerGroup {
  id: string;
  label: string;
  children: string[];
}

/** Groups mirror the actual section structure of the template so the
 *  Layers panel reads as a real outline, not a flat id dump. */
export const LAYER_GROUPS: LayerGroup[] = [
  { id: 'navbar', label: 'Navbar', children: ['brand', 'nav-link-pricing', 'nav-link-docs'] },
  { id: 'hero', label: 'Hero', children: ['hero-heading', 'hero-description', 'hero-primary-button', 'hero-secondary-button'] },
  { id: 'feature-section', label: 'Features', children: ['feature-1', 'feature-2', 'feature-3'] },
  { id: 'cta', label: 'CTA', children: ['cta-heading', 'cta-button'] },
  { id: 'footer', label: 'Footer', children: [] },
];
