import type { KeyboardEvent, MouseEvent } from 'react';
import type { Viewport } from '../../model/types';
import { resolveElementProperties } from '../../responsive/resolve';
import { useEditorStore } from '../../store/useEditorStore';

const VIEWPORT_WIDTH: Record<Viewport, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 375,
};

/** Feature grid column count per simulated viewport. Driven by JS/inline style
 *  rather than Tailwind's `md:`/`lg:` prefixes, because those respond to the
 *  REAL browser viewport width — not the simulated preview container, which
 *  can be 375px wide inside a browser window that's still >768px wide. Using
 *  Tailwind breakpoints here was the root cause of the 3-column-squeezed-into-
 *  375px mobile bug. */
const FEATURE_COLUMNS: Record<Viewport, number> = {
  desktop: 3,
  tablet: 2,
  mobile: 1,
};

/** Renders a single element by id, always reading live from the store so it
 *  reflects manual edits, code edits, accepted AI edits, and restores. */
function ElementBox({ id, className = '' }: { id: string; className?: string }) {
  const element = useEditorStore((s) => s.template.elements[id]);
  const activeViewport = useEditorStore((s) => s.activeViewport);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const selectElement = useEditorStore((s) => s.selectElement);

  if (!element) return null;

  const props = resolveElementProperties(element, activeViewport);
  const selected = selectedIds.includes(id);

  const handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    selectElement(id, e.shiftKey || e.metaKey || e.ctrlKey);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectElement(id, e.shiftKey);
    }
  };

  const style: React.CSSProperties = {
    fontSize: props.fontSize,
    fontWeight: props.fontWeight,
    color: props.color,
    backgroundColor: props.backgroundColor,
    width: props.width,
    padding: props.padding,
    textAlign: props.align,
    order: props.order,
    // Prevent long words (e.g. narrow mobile cards) from wrapping character-by-character
    // while still allowing natural word wrap.
    overflowWrap: 'break-word',
    wordBreak: 'normal',
  };

  const outlineClass = selected
    ? 'outline outline-2 outline-[var(--color-accent)] outline-offset-2'
    : 'outline outline-1 outline-transparent hover:outline-[var(--color-border)]';

  const content = props.content ?? '';

  const Tag = (
    element.type === 'heading' ? (id === 'cta-heading' ? 'h2' : 'h1') :
    element.type === 'button' ? 'button' :
    element.type === 'navLink' ? 'a' :
    'div'
  ) as React.ElementType;

  return (
    <div className="relative inline-block max-w-full">
      {selected && (
        <span
          aria-hidden="true"
          className="absolute -top-5 left-0 text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--color-accent)] text-white whitespace-nowrap z-10"
        >
          {id}
        </span>
      )}
      <Tag
        tabIndex={0}
        aria-selected={selected}
        aria-label={`${element.type}: ${content.slice(0, 40)}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        style={style}
        className={`cursor-pointer rounded transition-shadow max-w-full ${outlineClass} ${className}`}
      >
        {content}
      </Tag>
    </div>
  );
}

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  const element = useEditorStore((s) => s.template.elements[id]);
  const activeViewport = useEditorStore((s) => s.activeViewport);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const selectElement = useEditorStore((s) => s.selectElement);
  if (!element) return null;
  const props = resolveElementProperties(element, activeViewport);
  const selected = selectedIds.includes(id);

  return (
    <section
      tabIndex={0}
      aria-selected={selected}
      aria-label={`section: ${id}`}
      onClick={(e) => {
        e.stopPropagation();
        selectElement(id, e.shiftKey || e.metaKey || e.ctrlKey);
      }}
      style={{ backgroundColor: props.backgroundColor, padding: props.padding }}
      className={`rounded overflow-hidden ${selected ? 'outline outline-2 outline-[var(--color-accent)] outline-offset-2' : 'outline outline-1 outline-transparent'}`}
    >
      {children}
    </section>
  );
}

export function Canvas() {
  const activeViewport = useEditorStore((s) => s.activeViewport);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const width = VIEWPORT_WIDTH[activeViewport];
  const featureColumns = FEATURE_COLUMNS[activeViewport];
  const isMobile = activeViewport === 'mobile';

  return (
    <div className="flex-1 overflow-auto bg-[var(--color-border)]/30 p-6" onClick={clearSelection}>
      <div className="mx-auto text-xs text-[var(--color-muted)] mb-2 text-center">{width}px preview</div>
      <div
        className="mx-auto bg-white shadow-sm border border-[var(--color-border)] transition-[width] duration-200 overflow-hidden"
        style={{ width, maxWidth: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <Section id="navbar">
          <div className={`flex items-center gap-3 ${isMobile ? 'flex-wrap' : 'justify-between'}`}>
            <ElementBox id="brand" />
            <nav className="flex gap-3 flex-wrap">
              <ElementBox id="nav-link-pricing" />
              <ElementBox id="nav-link-docs" />
            </nav>
          </div>
        </Section>

        <Section id="hero">
          <div className="flex flex-col gap-4 w-full" style={{ maxWidth: isMobile ? '100%' : '36rem' }}>
            <ElementBox id="hero-heading" className="w-full" />
            <ElementBox id="hero-description" className="w-full" />
            <div className={`flex gap-3 ${isMobile ? 'flex-col items-stretch' : 'flex-row'}`}>
              <ElementBox id="hero-primary-button" />
              <ElementBox id="hero-secondary-button" />
            </div>
          </div>
        </Section>

        <Section id="feature-section">
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${featureColumns}, minmax(0, 1fr))` }}
          >
            <ElementBox id="feature-1" className="w-full block" />
            <ElementBox id="feature-2" className="w-full block" />
            <ElementBox id="feature-3" className="w-full block" />
          </div>
        </Section>

        <Section id="cta">
          <div className="flex flex-col items-center gap-4 text-center w-full">
            <ElementBox id="cta-heading" className="w-full" />
            <ElementBox id="cta-button" />
          </div>
        </Section>

        <ElementBox id="footer" className="w-full block" />
      </div>
    </div>
  );
}
