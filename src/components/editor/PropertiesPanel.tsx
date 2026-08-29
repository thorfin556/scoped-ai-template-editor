import { useEditorStore } from '../../store/useEditorStore';
import { resolveElementProperties } from '../../responsive/resolve';
import { labelFor } from '../../model/labels';
import { ScopeSwitcher } from '../layout/ScopeSwitcher';

export function PropertiesPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const template = useEditorStore((s) => s.template);
  const activeViewport = useEditorStore((s) => s.activeViewport);
  const applyManualEdit = useEditorStore((s) => s.applyManualEdit);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-1">Selection</h2>
        {selectedIds.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            Nothing selected. Select an element on the canvas or from Layers.
          </p>
        ) : selectedIds.length === 1 ? (
          <p className="text-sm font-medium text-[var(--color-ink)]">{labelFor(selectedIds[0])}</p>
        ) : (
          <p className="text-sm font-medium text-[var(--color-ink)]">{selectedIds.length} elements selected</p>
        )}
      </div>

      {selectedIds.length > 0 && (
        <>
          <ScopeSwitcher />
          <PropertiesFields
            selectedIds={selectedIds}
            template={template}
            activeViewport={activeViewport}
            applyManualEdit={applyManualEdit}
          />
        </>
      )}
    </div>
  );
}

function PropertiesFields({
  selectedIds,
  template,
  activeViewport,
  applyManualEdit,
}: {
  selectedIds: string[];
  template: ReturnType<typeof useEditorStore.getState>['template'];
  activeViewport: ReturnType<typeof useEditorStore.getState>['activeViewport'];
  applyManualEdit: ReturnType<typeof useEditorStore.getState>['applyManualEdit'];
}) {
  const first = template.elements[selectedIds[0]];
  const resolved = first ? resolveElementProperties(first, activeViewport) : {};

  const field = (
    label: string,
    key: 'content' | 'fontSize' | 'fontWeight' | 'color' | 'backgroundColor' | 'padding',
    type: 'text' | 'number' | 'color' = 'text'
  ) => {
    const value = (resolved as any)[key] ?? '';
    const isNumber = type === 'number';
    const isColor = type === 'color';
    return (
      <div>
        <label htmlFor={`prop-${key}`} className="block text-xs font-medium text-[var(--color-muted)] mb-1">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={`prop-${key}`}
            type={isNumber ? 'number' : isColor ? 'text' : 'text'}
            value={value}
            onChange={(e) =>
              applyManualEdit(selectedIds, {
                [key]: isNumber ? Number(e.target.value) : e.target.value,
              } as any)
            }
            className="w-full text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
          />
          {isColor && value && (
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded border border-[var(--color-border)] shrink-0"
              style={{ backgroundColor: value }}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2">Properties</h2>
      <div className="space-y-3">
        {field('Content', 'content')}
        {field('Font size', 'fontSize', 'number')}
        {field('Font weight', 'fontWeight', 'number')}
        {field('Text color', 'color', 'color')}
        {field('Background color', 'backgroundColor', 'color')}
        {field('Spacing / padding', 'padding')}
      </div>
    </div>
  );
}
