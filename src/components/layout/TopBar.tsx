import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { ViewportSwitcher } from './ViewportSwitcher';

function SavedIndicator() {
  const revision = useEditorStore((s) => s.template.revision);
  const [status, setStatus] = useState<'saved' | 'saving'>('saved');

  useEffect(() => {
    // Every commit is persisted synchronously in the store, so by the time
    // this effect runs the write has already happened — this briefly shows
    // "Saving…" purely to communicate that edits are being saved, then
    // settles back to "Saved".
    setStatus('saving');
    const t = setTimeout(() => setStatus('saved'), 400);
    return () => clearTimeout(t);
  }, [revision]);

  return (
    <span className="flex items-center gap-1 text-xs text-[var(--color-muted)]" role="status" aria-live="polite">
      {status === 'saved' ? (
        <>
          <Check size={13} className="text-[var(--color-success)]" aria-hidden="true" />
          Saved
        </>
      ) : (
        'Saving…'
      )}
    </span>
  );
}

export function TopBar() {
  const resetTemplate = useEditorStore((s) => s.resetTemplate);
  const [confirming, setConfirming] = useState(false);

  return (
    <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex-wrap">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-bold text-base sm:text-lg tracking-tight truncate">Scoped AI Editor</span>
        <SavedIndicator />
      </div>
      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
        <ViewportSwitcher />
        {confirming ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[var(--color-muted)] hidden sm:inline">Reset template and clear history?</span>
            <button
              onClick={() => {
                resetTemplate();
                setConfirming(false);
              }}
              className="px-2 py-1 rounded bg-[var(--color-danger)] text-white text-xs hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
            >
              Confirm reset
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="px-2 py-1 rounded border border-[var(--color-border)] text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="text-sm px-3 py-1.5 rounded border border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
          >
            Reset template
          </button>
        )}
      </div>
    </header>
  );
}
