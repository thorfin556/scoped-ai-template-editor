import type {
  AIProposal,
  EditScope,
  ElementProperties,
  ProposedElementChange,
  Template,
} from '../model/types';
import { resolveElementProperties } from '../responsive/resolve';
import { AI_ALLOWED_FIELDS } from '../validation/validateCommand';

/** Example instructions shown in the UI; clicking one fills the instruction field. */
export const EXAMPLE_INSTRUCTIONS = [
  { label: 'Content rewrite', text: 'Rewrite the hero heading to focus on small businesses.' },
  { label: 'Style change', text: 'Make the primary button blue.' },
  { label: 'Move/resize/reorder', text: 'Move the primary button lower.' },
  { label: 'Responsive adjustment', text: 'Make the hero heading smaller on mobile.' },
  { label: 'Multi-element edit', text: 'Make the selected hero elements more compact.' },
  { label: 'Failure example', text: 'Change the footer even though it is not selected.' },
];

let proposalCounter = 0;
function newProposalId() {
  proposalCounter += 1;
  return `prop_${Date.now()}_${proposalCounter}`;
}

function viewportForScope(scope: EditScope): 'desktop' | 'tablet' | 'mobile' {
  return scope === 'all' ? 'desktop' : scope;
}

function pickChanges(
  instruction: string,
  current: ElementProperties
): Partial<ElementProperties> | null {
  const text = instruction.toLowerCase();

  if (text.includes('blue')) {
    return { backgroundColor: '#2563EB', color: '#FFFFFF' };
  }
  if (text.includes('rewrite') || text.includes('focus on small business')) {
    return { content: 'Built for small businesses that don\u2019t have time to waste' };
  }
  if (text.includes('smaller')) {
    const size = current.fontSize ?? 16;
    return { fontSize: Math.max(12, Math.round(size * 0.75)) };
  }
  if (text.includes('bigger') || text.includes('larger')) {
    const size = current.fontSize ?? 16;
    return { fontSize: Math.round(size * 1.25) };
  }
  if (text.includes('lower') || text.includes('move')) {
    const order = current.order ?? 1;
    return { order: order + 1 };
  }
  if (text.includes('compact')) {
    return { padding: '8px', fontSize: current.fontSize ? Math.max(12, current.fontSize - 4) : undefined };
  }

  return null;
}

interface GenerateArgs {
  template: Template;
  instruction: string;
  selectedIds: string[];
  scope: EditScope;
}

/**
 * Deterministic: the same instruction + selectedIds + template state + scope
 * always produces the same proposal. No randomness, no external calls.
 */
export function generateProposal({ template, instruction, selectedIds, scope }: GenerateArgs): AIProposal {
  const trimmed = instruction.trim();
  const base: AIProposal = {
    id: newProposalId(),
    instruction: trimmed,
    scope,
    requestedElementIds: selectedIds,
    baseRevision: template.revision,
    changes: [],
  };

  if (selectedIds.length === 0) {
    return { ...base, failure: 'No elements are selected. Select one or more elements before requesting an AI edit.' };
  }

  // Safe-failure demo: explicit "footer even though not selected" style instructions
  // reference an element outside selection.
  const mentionsFooterButNotSelected = trimmed.toLowerCase().includes('footer') && !selectedIds.includes('footer');
  if (mentionsFooterButNotSelected) {
    return {
      ...base,
      failure: 'The instruction references the footer, which is outside the current selection. AI edits may only target selected elements.',
    };
  }

  const viewport = viewportForScope(scope);
  const changes: ProposedElementChange[] = [];

  for (const id of selectedIds) {
    const element = template.elements[id];
    if (!element) continue;
    const current = resolveElementProperties(element, viewport);
    const proposedChanges = pickChanges(trimmed, current);

    if (!proposedChanges) {
      changes.push({
        elementId: id,
        scope,
        before: {},
        after: {},
        changedFields: [],
        status: 'invalid',
        invalidReason: 'Unsupported instruction for this element. Try one of the example prompts.',
      });
      continue;
    }

    const allowedOnly: Partial<ElementProperties> = {};
    for (const key of Object.keys(proposedChanges) as (keyof ElementProperties)[]) {
      if (AI_ALLOWED_FIELDS.includes(key)) {
        (allowedOnly as any)[key] = (proposedChanges as any)[key];
      }
    }

    const before: Partial<ElementProperties> = {};
    for (const key of Object.keys(allowedOnly) as (keyof ElementProperties)[]) {
      (before as any)[key] = (current as any)[key];
    }

    changes.push({
      elementId: id,
      scope,
      before,
      after: allowedOnly,
      changedFields: Object.keys(allowedOnly) as (keyof ElementProperties)[],
      status: 'pending',
    });
  }

  return { ...base, changes };
}
