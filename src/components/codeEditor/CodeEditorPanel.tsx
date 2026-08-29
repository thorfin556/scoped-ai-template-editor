import Editor from '@monaco-editor/react';
import { useEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import { labelFor } from '../../model/labels';

const SCOPE_LABEL: Record<string, string> = {
  all: 'All views',
  desktop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile',
};

/** How long to wait for Monaco's CDN-hosted assets before falling back to a
 *  plain textarea. @monaco-editor/react fetches Monaco from a CDN at runtime
 *  by default; in a network-restricted environment that fetch can hang
 *  indefinitely with no error callback, so a hard timeout is the only way to
 *  guarantee the code-editing requirement is still met. */
const MONACO_LOAD_TIMEOUT_MS = 4000;

export function CodeEditorPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const template = useEditorStore((s) => s.template);
  const editScope = useEditorStore((s) => s.editScope);
  const applyCodeEdit = useEditorStore((s) => s.applyCodeEdit);
  const lastCodeEditError = useEditorStore((s) => s.lastCodeEditError);

  const elementId = selectedIds[0];
  const element = elementId ? template.elements[elementId] : null;

  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<'idle' | 'valid' | 'invalid' | 'committed'>('idle');
  const [monacoReady, setMonacoReady] = useState(false);
  const [monacoTimedOut, setMonacoTimedOut] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      if (!monacoReady) setMonacoTimedOut(true);
    }, MONACO_LOAD_TIMEOUT_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (element) {
      const scopedValues = editScope === 'all' ? element.base : element.overrides[editScope];
      setDraft(JSON.stringify({ id: element.id, type: element.type, style: scopedValues }, null, 2));
      setStatus('idle');
    }
  }, [element?.id, element?.revision, editScope]);

  if (selectedIds.length > 1) {
    return (
      <div className="text-sm text-[var(--color-muted)] p-4 border border-dashed border-[var(--color-border)] rounded">
        Code editing works on a single element at a time. Select one element to edit its JSON.
      </div>
    );
  }

  if (!element) {
    return (
      <div className="text-sm text-[var(--color-muted)] p-4 border border-dashed border-[var(--color-border)] rounded">
        Select an element on the canvas or from Layers to edit it as JSON.
      </div>
    );
  }

  const handleChange = (value: string | undefined) => {
    const v = value ?? '';
    setDraft(v);
    try {
      JSON.parse(v);
      setStatus('valid');
    } catch {
      setStatus('invalid');
    }
  };

  const handleCommit = () => {
    const result = applyCodeEdit(element.id, draft);
    setStatus(result.ok ? 'committed' : 'invalid');
  };

  const statusLabel: Record<typeof status, string> = {
    idle: 'Unchanged',
    valid: 'Valid — not yet committed',
    invalid: 'Invalid JSON',
    committed: 'Committed',
  };

  const statusColor =
    status === 'invalid' ? 'text-[var(--color-danger)] bg-[var(--color-danger)]/10' :
    status === 'committed' ? 'text-[var(--color-success)] bg-[var(--color-success)]/10' :
    status === 'valid' ? 'text-[var(--color-accent)] bg-[var(--color-accent)]/10' :
    'text-[var(--color-muted)] bg-[var(--color-border)]/40';

  const useFallback = monacoTimedOut && !monacoReady;

  return (
    <div className="space-y-2">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-1">Code Editor</h2>
        <dl className="text-xs text-[var(--color-muted)] grid grid-cols-2 gap-y-1">
          <dt>Editing</dt>
          <dd className="text-[var(--color-ink)] font-medium">{labelFor(element.id)}</dd>
          <dt>Scope</dt>
          <dd className="text-[var(--color-ink)] font-medium">{SCOPE_LABEL[editScope]}</dd>
        </dl>
      </div>

      <div className="flex items-center justify-between">
        <span id="code-status-label" className="text-xs text-[var(--color-muted)]">JSON</span>
        <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${statusColor}`} role="status" aria-live="polite">
          {statusLabel[status]}
        </span>
      </div>

      <div
        className="border border-[var(--color-border)] rounded overflow-hidden"
        aria-labelledby="code-status-label"
        style={{ height: 220 }}
      >
        {useFallback ? (
          <label className="block h-full">
            <span className="sr-only">Element JSON (plain text editor — Monaco could not load)</span>
            <textarea
              value={draft}
              onChange={(e) => handleChange(e.target.value)}
              spellCheck={false}
              className="w-full h-full resize-none bg-[#1e1e1e] text-[#d4d4d4] font-mono text-xs p-3 focus:outline-none"
            />
          </label>
        ) : (
          <Editor
            height="220px"
            defaultLanguage="json"
            value={draft}
            onChange={handleChange}
            theme="vs-dark"
            loading={<div className="h-full flex items-center justify-center text-xs text-[var(--color-muted)] bg-[#1e1e1e]">Loading editor…</div>}
            onMount={() => {
              setMonacoReady(true);
              if (timeoutRef.current) clearTimeout(timeoutRef.current);
            }}
            options={{ minimap: { enabled: false }, fontSize: 13 }}
          />
        )}
      </div>

      {useFallback && (
        <p className="text-xs text-[var(--color-muted)]">
          Using a plain-text JSON editor — the full Monaco editor couldn't load (likely a network restriction). Validation and commit behavior are unaffected.
        </p>
      )}

      {lastCodeEditError && status === 'invalid' && (
        <p role="alert" className="text-xs text-[var(--color-danger)]">{lastCodeEditError}</p>
      )}

      <button
        onClick={handleCommit}
        disabled={status === 'invalid' || status === 'idle'}
        className="px-3 py-1.5 text-sm rounded bg-[var(--color-accent)] text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--color-accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
      >
        Validate &amp; Apply
      </button>
    </div>
  );
}
