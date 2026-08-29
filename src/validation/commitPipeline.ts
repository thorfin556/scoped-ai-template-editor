import type { EditCommand, HistoryEntry, Template, ValidationResult } from '../model/types';
import { validateCommand } from './validateCommand';

export interface CommitResult {
  template: Template;
  historyEntries: HistoryEntry[];
  validation: ValidationResult;
}

let entryCounter = 0;
function newHistoryId() {
  entryCounter += 1;
  return `hist_${Date.now()}_${entryCounter}`;
}

/**
 * The single commit boundary. Canvas edits, code edits, and accepted AI
 * proposals all end up calling this function with a typed EditCommand.
 *
 * A "commit" = one validated EditCommand applied atomically across all of
 * its target elements. If validation fails, the template is returned
 * unchanged (never partially applied) and no history is written.
 */
export function commit(
  template: Template,
  command: EditCommand,
  selectedIds?: string[]
): CommitResult {
  const validation = validateCommand(template, command, { selectedIds });
  if (!validation.valid) {
    return { template, historyEntries: [], validation };
  }

  const nextElements = { ...template.elements };
  const historyEntries: HistoryEntry[] = [];

  for (const id of command.targetIds) {
    const el = nextElements[id];
    const changes = command.changes[id];

    const before =
      command.scope === 'all'
        ? { ...el.base }
        : { ...el.overrides[command.scope] };

    let updatedElement;
    if (command.scope === 'all') {
      updatedElement = {
        ...el,
        base: { ...el.base, ...changes },
        revision: el.revision + 1,
      };
    } else {
      updatedElement = {
        ...el,
        overrides: {
          ...el.overrides,
          [command.scope]: { ...el.overrides[command.scope], ...changes },
        },
        revision: el.revision + 1,
      };
    }
    nextElements[id] = updatedElement;

    historyEntries.push({
      id: newHistoryId(),
      elementId: id,
      scope: command.scope,
      source: command.source,
      before,
      after: changes,
      timestamp: Date.now(),
    });
  }

  const nextTemplate: Template = {
    ...template,
    elements: nextElements,
    revision: template.revision + 1,
  };

  return { template: nextTemplate, historyEntries, validation };
}

/** Restore a single element+scope to a prior value. Produces a NEW commit
 *  (source: 'restore') rather than rewinding shared history — unrelated
 *  elements and viewports are untouched. */
export function restoreFromHistory(
  template: Template,
  entry: HistoryEntry
): CommitResult {
  const command: EditCommand = {
    source: 'restore',
    targetIds: [entry.elementId],
    scope: entry.scope,
    baseRevision: template.revision,
    changes: { [entry.elementId]: entry.before },
  };
  return commit(template, command);
}
