import type { EditScope } from '../../model/types';
import { useEditorStore } from '../../store/useEditorStore';

const SCOPES: { key: EditScope; label: string }[] = [
  { key: 'all', label: 'All views' },
  { key: 'desktop', label: 'Desktop' },
  { key: 'tablet', label: 'Tablet' },
  { key: 'mobile', label: 'Mobile' },
];

export function ScopeSwitcher() {
  const editScope = useEditorStore((s) => s.editScope);
  const setEditScope = useEditorStore((s) => s.setEditScope);

  return (
    <div>
      <label htmlFor="scope-select" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
        Edit scope
      </label>
      <select
        id="scope-select"
        value={editScope}
        onChange={(e) => setEditScope(e.target.value as EditScope)}
        className="w-full text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
      >
        {SCOPES.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}
