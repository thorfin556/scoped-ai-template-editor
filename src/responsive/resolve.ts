import type { ElementProperties, TemplateElement, Viewport } from '../model/types';

/**
 * Resolution order: viewport override wins over base, per-property.
 * resolvedValue = viewportOverride[property] ?? base[property]
 *
 * This means a mobile-only override for `fontSize` does not affect
 * `color` on mobile (falls back to base), and never touches desktop/tablet.
 */
export function resolveElementProperties(
  element: TemplateElement,
  viewport: Viewport
): ElementProperties {
  const override = element.overrides[viewport];
  return { ...element.base, ...override };
}
