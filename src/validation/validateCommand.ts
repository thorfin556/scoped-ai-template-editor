import {
  EDITABLE_PROPERTY_KEYS,
  type EditCommand,
  type PropertyKey,
  type Template,
  type ValidationResult,
} from '../model/types';

/** Fields AI edits are permitted to touch. A conservative subset of all
 *  editable properties — AI should not be able to rewire structural
 *  concerns like `order` or `href`. */
export const AI_ALLOWED_FIELDS: PropertyKey[] = [
  'content',
  'fontSize',
  'fontWeight',
  'color',
  'backgroundColor',
  'width',
  'height',
  'padding',
  'align',
];

interface ValidateOptions {
  /** For AI commands: the element IDs the user actually had selected
   *  when the proposal was requested. AI may only target these. */
  selectedIds?: string[];
}

export function validateCommand(
  template: Template,
  command: EditCommand,
  options: ValidateOptions = {}
): ValidationResult {
  const errors: ValidationResult['errors'] = [];

  if (!command.targetIds || command.targetIds.length === 0) {
    errors.push({ code: 'invalid_payload', message: 'Command has no target elements.' });
    return { valid: false, errors };
  }

  if (command.baseRevision !== template.revision) {
    errors.push({
      code: 'stale_revision',
      message: `Command was built against revision ${command.baseRevision}, current is ${template.revision}.`,
    });
  }

  for (const id of command.targetIds) {
    const el = template.elements[id];
    if (!el) {
      errors.push({ code: 'unknown_element', message: `Unknown element id "${id}".`, elementId: id });
      continue;
    }

    if (command.source === 'ai' && options.selectedIds) {
      if (!options.selectedIds.includes(id)) {
        errors.push({
          code: 'target_not_selected',
          message: `AI attempted to target "${id}", which is not in the current selection.`,
          elementId: id,
        });
      }
    }

    const changes = command.changes[id];
    if (!changes) {
      errors.push({ code: 'invalid_payload', message: `No changes provided for "${id}".`, elementId: id });
      continue;
    }

    for (const key of Object.keys(changes) as PropertyKey[]) {
      if (!EDITABLE_PROPERTY_KEYS.includes(key)) {
        errors.push({
          code: 'invalid_property',
          message: `"${key}" is not a recognized editable property.`,
          elementId: id,
        });
        continue;
      }
      if (command.source === 'ai' && !AI_ALLOWED_FIELDS.includes(key)) {
        errors.push({
          code: 'forbidden_property',
          message: `AI is not permitted to modify "${key}".`,
          elementId: id,
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
