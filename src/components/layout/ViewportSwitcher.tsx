import type { Viewport } from '../../model/types';
import { useEditorStore } from '../../store/useEditorStore';

const VIEWPORTS: { key: Viewport; label: string }[] = [
  { key: 'desktop', label: 'Desktop' },
  { key: 'tablet', label: 'Tablet' },
  { key: 'mobile', label: 'Mobile' },
];

export function ViewportSwitcher() {
  const activeViewport = useEditorStore((s) => s.activeViewport);
  const setViewport = useEditorStore((s) => s.setViewport);

  return (
    <div role="radiogroup" aria-label="Preview viewport" className="flex gap-1 rounded-md border border-[var(--color-border)] p-1 bg-[var(--color-surface)]">
      {VIEWPORTS.map((vp) => {
        const active = activeViewport === vp.key;
        return (
          <button
            key={vp.key}
            role="radio"
            aria-checked={active}
            onClick={() => setViewport(vp.key)}
            className={
              'px-3 py-1.5 text-sm rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ' +
              (active
                ? 'bg-[var(--color-accent)]/10 text-[var(--color-accent)] border border-[var(--color-accent)]'
                : 'text-[var(--color-muted)] border border-transparent hover:text-[var(--color-ink)]')
            }
          >
            {vp.label}
          </button>
        );
      })}
    </div>
  );
}
