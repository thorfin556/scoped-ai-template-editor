import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { LAYER_GROUPS, labelFor } from '../../model/labels';

function LayerRow({ id, indent = false }: { id: string; indent?: boolean }) {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const selectElement = useEditorStore((s) => s.selectElement);
  const selected = selectedIds.includes(id);

  return (
    <li>
      <button
        onClick={(e) => selectElement(id, e.shiftKey || e.metaKey || e.ctrlKey)}
        aria-pressed={selected}
        title={id}
        className={
          'w-full text-left text-sm px-2 py-1 rounded flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ' +
          (indent ? 'pl-6' : '') +
          ' ' +
          (selected
            ? 'bg-[var(--color-accent)]/10 text-[var(--color-accent)] font-medium'
            : 'text-[var(--color-ink)] hover:bg-[var(--color-border)]/40')
        }
      >
        {selected && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] shrink-0" />}
        <span className="truncate">{labelFor(id)}</span>
      </button>
    </li>
  );
}

function LayerGroupRow({ groupId, label, children }: { groupId: string; label: string; children: string[] }) {
  const [open, setOpen] = useState(true);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const selectElement = useEditorStore((s) => s.selectElement);
  const groupSelected = selectedIds.includes(groupId);

  return (
    <li>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${label}`}
          className="p-0.5 rounded text-[var(--color-muted)] hover:text-[var(--color-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        >
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        <button
          onClick={(e) => selectElement(groupId, e.shiftKey || e.metaKey || e.ctrlKey)}
          aria-pressed={groupSelected}
          title={groupId}
          className={
            'flex-1 text-left text-sm px-1.5 py-1 rounded font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ' +
            (groupSelected ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink)] hover:bg-[var(--color-border)]/40')
          }
        >
          {label}
        </button>
      </div>
      {open && children.length > 0 && (
        <ul className="space-y-0.5 mt-0.5">
          {children.map((childId) => (
            <LayerRow key={childId} id={childId} indent />
          ))}
        </ul>
      )}
    </li>
  );
}

export function SelectionPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);

  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2">Layers</h2>
      <ul className="space-y-1 max-h-72 overflow-auto mb-4">
        {LAYER_GROUPS.map((group) => (
          <LayerGroupRow key={group.id} groupId={group.id} label={group.label} children={group.children} />
        ))}
      </ul>

      <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-1">Selected</h2>
      {selectedIds.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">Nothing selected</p>
      ) : (
        <ul className="text-sm space-y-0.5">
          {selectedIds.map((id) => (
            <li key={id} className="text-[var(--color-accent)]">{labelFor(id)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
