import { useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import { EXAMPLE_INSTRUCTIONS } from '../../ai/scenarioEngine';
import { labelFor } from '../../model/labels';

const SCOPE_LABEL: Record<string, string> = {
  all: 'All views',
  desktop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  invalid: 'Invalid',
};

function formatValue(v: unknown): string {
  if (v === undefined || v === null || v === '') return '—';
  return String(v);
}

export function AIPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editScope = useEditorStore((s) => s.editScope);
  const activeProposal = useEditorStore((s) => s.activeProposal);
  const requestAIProposal = useEditorStore((s) => s.requestAIProposal);
  const acceptProposalElement = useEditorStore((s) => s.acceptProposalElement);
  const rejectProposalElement = useEditorStore((s) => s.rejectProposalElement);
  const dismissProposal = useEditorStore((s) => s.dismissProposal);

  const [instruction, setInstruction] = useState('');

  const handleGenerate = () => {
    if (!instruction.trim()) return;
    requestAIProposal(instruction);
  };

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2">AI Edit</h2>
        <dl className="text-xs text-[var(--color-muted)] grid grid-cols-2 gap-y-1 mb-3">
          <dt>Selected</dt>
          <dd className="text-[var(--color-ink)] font-medium">
            {selectedIds.length === 0 ? 'None' : `${selectedIds.length} element${selectedIds.length > 1 ? 's' : ''}`}
          </dd>
          <dt>Scope</dt>
          <dd className="text-[var(--color-ink)] font-medium">{SCOPE_LABEL[editScope]}</dd>
        </dl>

        <label htmlFor="ai-instruction" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
          Instruction
        </label>
        <textarea
          id="ai-instruction"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={2}
          placeholder="e.g. Make the primary button blue."
          className="w-full text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        />
      </div>

      <div>
        <h3 className="text-xs font-medium text-[var(--color-muted)] mb-1.5">Examples</h3>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_INSTRUCTIONS.map((ex) => (
            <button
              key={ex.label}
              onClick={() => setInstruction(ex.text)}
              className="text-xs px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] hover:text-[var(--color-accent)] hover:border-[var(--color-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {selectedIds.length === 0 && (
        <p className="text-xs text-[var(--color-muted)]">Select one or more elements to enable AI edits.</p>
      )}

      <button
        onClick={handleGenerate}
        disabled={selectedIds.length === 0 || !instruction.trim()}
        className="px-3 py-1.5 text-sm rounded bg-[var(--color-accent)] text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--color-accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
      >
        Generate proposal
      </button>

      {activeProposal && (
        <div className="border border-[var(--color-border)] rounded p-3 bg-white space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              Proposed changes
            </h3>
            <button
              onClick={dismissProposal}
              className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] rounded"
            >
              Dismiss
            </button>
          </div>

          {!activeProposal.failure && (
            <p className="text-xs text-[var(--color-muted)] italic">
              Nothing has changed yet — review each element below and accept or reject it.
            </p>
          )}

          {activeProposal.failure && (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {activeProposal.failure}
            </p>
          )}

          {activeProposal.changes.map((change) => (
            <div key={change.elementId} className="border-t border-[var(--color-border)] pt-2 first:border-t-0 first:pt-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{labelFor(change.elementId)}</span>
                <span
                  className={
                    'text-xs font-medium px-1.5 py-0.5 rounded ' +
                    (change.status === 'accepted' ? 'text-[var(--color-success)] bg-[var(--color-success)]/10' :
                     change.status === 'rejected' ? 'text-[var(--color-muted)] bg-[var(--color-border)]/40' :
                     change.status === 'invalid' ? 'text-[var(--color-danger)] bg-[var(--color-danger)]/10' :
                     'text-[var(--color-accent)] bg-[var(--color-accent)]/10')
                  }
                >
                  {STATUS_LABEL[change.status]}
                </span>
              </div>

              {change.status === 'invalid' && change.invalidReason && (
                <p role="alert" className="text-xs text-[var(--color-danger)] mb-1">{change.invalidReason}</p>
              )}

              {change.changedFields.length > 0 && (
                <div className="text-xs space-y-1.5 mb-1.5">
                  {change.changedFields.map((f) => (
                    <div key={f}>
                      <div className="text-[var(--color-muted)] font-medium">{f}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-border)]/40 text-[var(--color-ink)]">
                          {formatValue((change.before as any)[f])}
                        </span>
                        <span aria-hidden="true" className="text-[var(--color-muted)]">→</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-accent)]/10 text-[var(--color-accent)] font-medium">
                          {formatValue((change.after as any)[f])}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="text-[var(--color-muted)]">Viewport scope: {SCOPE_LABEL[change.scope]}</div>
                </div>
              )}

              {change.status === 'pending' && (
                <div className="flex gap-2 mt-1.5">
                  <button
                    onClick={() => acceptProposalElement(change.elementId)}
                    className="text-xs px-2 py-1 rounded bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => rejectProposalElement(change.elementId)}
                    className="text-xs px-2 py-1 rounded border border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-border)]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
