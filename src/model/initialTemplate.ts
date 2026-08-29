import type { Template, TemplateElement } from './types';

/** Original one-page SaaS landing template, authored for this assignment.
 *  No external template/theme was used as a source. */
function el(
  id: string,
  type: TemplateElement['type'],
  parentId: string | null,
  base: TemplateElement['base']
): TemplateElement {
  return {
    id,
    type,
    parentId,
    base,
    overrides: { desktop: {}, tablet: {}, mobile: {} },
    revision: 0,
  };
}

export function createInitialTemplate(): Template {
  const elements: Record<string, TemplateElement> = {};
  const add = (e: TemplateElement) => (elements[e.id] = e);

  add(el('navbar', 'navbar', null, { backgroundColor: '#FBF9F4', padding: '16px 32px' }));
  add(el('brand', 'brand', 'navbar', { content: 'Ridgeline', fontSize: 20, fontWeight: 700, color: '#151515' }));
  add(el('nav-link-pricing', 'navLink', 'navbar', { content: 'Pricing', color: '#6F6A63', fontSize: 15 }));
  add(el('nav-link-docs', 'navLink', 'navbar', { content: 'Docs', color: '#6F6A63', fontSize: 15 }));

  add(el('hero', 'section', null, { backgroundColor: '#F5F1E9', padding: '96px 32px' }));
  add(
    el('hero-heading', 'heading', 'hero', {
      content: 'Run your small business without the spreadsheet chaos',
      fontSize: 48,
      fontWeight: 700,
      color: '#151515',
      align: 'left',
    })
  );
  add(
    el('hero-description', 'paragraph', 'hero', {
      content: 'Ridgeline brings invoicing, scheduling, and inventory into one calm workspace built for owner-operators.',
      fontSize: 18,
      color: '#6F6A63',
    })
  );
  add(
    el('hero-primary-button', 'button', 'hero', {
      content: 'Start free trial',
      backgroundColor: '#D96F3F',
      color: '#FFFFFF',
      fontSize: 16,
      padding: '12px 24px',
      order: 1,
    })
  );
  add(
    el('hero-secondary-button', 'button', 'hero', {
      content: 'Watch demo',
      backgroundColor: '#FBF9F4',
      color: '#151515',
      fontSize: 16,
      padding: '12px 24px',
      order: 2,
    })
  );

  add(el('feature-section', 'section', null, { backgroundColor: '#FFFFFF', padding: '72px 32px' }));
  add(
    el('feature-1', 'card', 'feature-section', {
      content: 'Invoicing — Get paid on time with automatic reminders.',
      backgroundColor: '#FBF9F4',
      padding: '24px',
      order: 1,
    })
  );
  add(
    el('feature-2', 'card', 'feature-section', {
      content: 'Scheduling — Keep every job and appointment in one calendar.',
      backgroundColor: '#FBF9F4',
      padding: '24px',
      order: 2,
    })
  );
  add(
    el('feature-3', 'card', 'feature-section', {
      content: 'Inventory — Know what you have before you run out.',
      backgroundColor: '#FBF9F4',
      padding: '24px',
      order: 3,
    })
  );

  add(el('cta', 'section', null, { backgroundColor: '#151515', padding: '64px 32px' }));
  add(
    el('cta-heading', 'heading', 'cta', {
      content: 'Ready to simplify your operations?',
      fontSize: 32,
      fontWeight: 700,
      color: '#FBF9F4',
      align: 'center',
    })
  );
  add(
    el('cta-button', 'button', 'cta', {
      content: 'Get started',
      backgroundColor: '#D96F3F',
      color: '#FFFFFF',
      fontSize: 16,
      padding: '12px 24px',
    })
  );

  add(
    el('footer', 'footer', null, {
      content: '© 2026 Ridgeline. All rights reserved.',
      backgroundColor: '#F5F1E9',
      color: '#6F6A63',
      fontSize: 14,
      padding: '32px',
    })
  );

  // Mobile overrides: tighter spacing and smaller headings so the mobile
  // preview looks intentionally designed for a narrow viewport rather than
  // a shrunk desktop layout. These only affect the `mobile` override map —
  // desktop/tablet base values are untouched.
  elements['hero-heading'].overrides.mobile = { fontSize: 30 };
  elements['hero'].overrides.mobile = { padding: '48px 20px' };
  elements['feature-section'].overrides.mobile = { padding: '40px 20px' };
  elements['cta'].overrides.mobile = { padding: '40px 20px' };
  elements['cta-heading'].overrides.mobile = { fontSize: 24 };
  elements['footer'].overrides.mobile = { padding: '24px 20px' };
  elements['navbar'].overrides.mobile = { padding: '12px 20px' };

  return {
    templateId: 'ridgeline-landing-v1',
    name: 'Ridgeline Landing Page',
    rootOrder: ['navbar', 'hero', 'feature-section', 'cta', 'footer'],
    elements,
    revision: 0,
  };
}
