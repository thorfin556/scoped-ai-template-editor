import { useEditorStore } from '../../store/useEditorStore';
import { labelFor } from '../../model/labels';

const SOURCE_LABEL: Record<string, string> = {
  canvas: 'Manual edit',
  code: 'Code edit',
  ai: 'AI edit',
  restore: 'Restore',
  system: 'System',
};

const SCOPE_LABEL: Record<string, string> = {
  all: 'All views',
  desktop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile',
};

function timeAgo(ts: number) {
  const seconds = Math.round((Date.now() - ts) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function HistoryPanel() {
  const history = useEditorStore((s) => s.history);
  const restoreHistoryEntry = useEditorStore((s) => s.restoreHistoryEntry);

  if (history.length === 0) {
    return (
      <div className="text-sm text-[var(--color-muted)] p-4 border border-dashed border-[var(--color-border)] rounded">
        No edits yet. Manual, code, and AI-accepted edits will appear here as you work.
      </div>
    );
  }

  // Most recent first — the latest entry is the current state of the log.
  const reversed = [...history].slice().reverse();
  const latestId = reversed[0]?.id;

  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2">History</h2>
      <ul className="divide-y divide-[var(--color-border)]">
        {reversed.map((entry, idx) => {
          const isLatest = entry.id === latestId;
          return (
            <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium truncate">{labelFor(entry.elementId)}</span>
                  {isLatest && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--color-accent)]/10 text-[var(--color-accent)] shrink-0">
                      Latest
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--color-muted)] mt-0.5">
                  {SOURCE_LABEL[entry.source] ?? entry.source} · {SCOPE_LABEL[entry.scope] ?? entry.scope}
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {timeAgo(entry.timestamp)} · rev {history.length - idx}
                </div>
              </div>
              <button
                onClick={() => restoreHistoryEntry(entry.id)}
                className="text-xs shrink-0 px-2 py-1 rounded border border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                aria-label={`Restore ${labelFor(entry.elementId)} to this revision (${SCOPE_LABEL[entry.scope] ?? entry.scope})`}
              >
                Restore
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
