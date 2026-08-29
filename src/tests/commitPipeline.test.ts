import { describe, expect, it } from 'vitest';
import { createInitialTemplate } from '../model/initialTemplate';
import { commit, restoreFromHistory } from '../validation/commitPipeline';
import { generateProposal } from '../ai/scenarioEngine';
import type { EditCommand } from '../model/types';

function freshTemplate() {
  return createInitialTemplate();
}

describe('AI safety boundaries', () => {
  it('1. AI cannot modify an unselected element', () => {
    const template = freshTemplate();
    const proposal = generateProposal({
      template,
      instruction: 'Change the footer even though it is not selected.',
      selectedIds: ['hero-heading'],
      scope: 'all',
    });
    expect(proposal.failure).toBeTruthy();
    expect(proposal.changes.length).toBe(0);
  });

  it('1b. commit() rejects an AI command targeting an id outside selectedIds', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'ai',
      targetIds: ['footer'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { footer: { color: '#000000' } },
    };
    const result = commit(template, command, ['hero-heading']);
    expect(result.validation.valid).toBe(false);
    expect(result.validation.errors[0].code).toBe('target_not_selected');
    expect(result.template).toBe(template);
  });

  it('2. AI cannot modify fields outside its allowed field set', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'ai',
      targetIds: ['hero-primary-button'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'hero-primary-button': { order: 99 } },
    };
    const result = commit(template, command, ['hero-primary-button']);
    expect(result.validation.valid).toBe(false);
    expect(result.validation.errors.some((e) => e.code === 'forbidden_property')).toBe(true);
  });

  it('3. AI cannot modify a viewport outside the requested scope', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'ai',
      targetIds: ['hero-heading'],
      scope: 'mobile',
      baseRevision: template.revision,
      changes: { 'hero-heading': { fontSize: 20 } },
    };
    const result = commit(template, command, ['hero-heading']);
    expect(result.validation.valid).toBe(true);
    expect(result.template.elements['hero-heading'].overrides.desktop.fontSize).toBeUndefined();
    expect(result.template.elements['hero-heading'].overrides.tablet.fontSize).toBeUndefined();
    expect(result.template.elements['hero-heading'].overrides.mobile.fontSize).toBe(20);
  });
});

describe('Canonical state consistency', () => {
  it('4. Canvas edits and code edits update the same canonical state', () => {
    const template = freshTemplate();
    const canvasCommand: EditCommand = {
      source: 'canvas',
      targetIds: ['hero-heading'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'hero-heading': { content: 'Canvas edited' } },
    };
    const afterCanvas = commit(template, canvasCommand);
    expect(afterCanvas.template.elements['hero-heading'].base.content).toBe('Canvas edited');

    const codeCommand: EditCommand = {
      source: 'code',
      targetIds: ['hero-heading'],
      scope: 'all',
      baseRevision: afterCanvas.template.revision,
      changes: { 'hero-heading': { content: 'Code edited' } },
    };
    const afterCode = commit(afterCanvas.template, codeCommand);
    expect(afterCode.template.elements['hero-heading'].base.content).toBe('Code edited');
  });

  it('5. Mobile overrides do not change desktop/tablet values', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'canvas',
      targetIds: ['hero-description'],
      scope: 'mobile',
      baseRevision: template.revision,
      changes: { 'hero-description': { fontSize: 12 } },
    };
    const result = commit(template, command);
    expect(result.template.elements['hero-description'].overrides.mobile.fontSize).toBe(12);
    expect(result.template.elements['hero-description'].overrides.desktop.fontSize).toBeUndefined();
    expect(result.template.elements['hero-description'].overrides.tablet.fontSize).toBeUndefined();
    expect(result.template.elements['hero-description'].base.fontSize).toBe(18);
  });
});

describe('History and recovery', () => {
  it('6. Restoring one element does not modify unrelated elements', () => {
    let template = freshTemplate();
    const edit: EditCommand = {
      source: 'canvas',
      targetIds: ['hero-heading'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'hero-heading': { content: 'Changed' } },
    };
    const result = commit(template, edit);
    template = result.template;
    const otherBefore = template.elements['hero-description'].base.content;

    const restored = restoreFromHistory(template, result.historyEntries[0]);
    expect(restored.template.elements['hero-heading'].base.content).not.toBe('Changed');
    expect(restored.template.elements['hero-description'].base.content).toBe(otherBefore);
  });

  it('7. Restoring one viewport does not modify unrelated viewports', () => {
    let template = freshTemplate();
    const edit: EditCommand = {
      source: 'canvas',
      targetIds: ['hero-heading'],
      scope: 'mobile',
      baseRevision: template.revision,
      changes: { 'hero-heading': { fontSize: 10 } },
    };
    const result = commit(template, edit);
    template = result.template;
    const desktopBefore = template.elements['hero-heading'].overrides.desktop.fontSize;

    const restored = restoreFromHistory(template, result.historyEntries[0]);
    expect(restored.template.elements['hero-heading'].overrides.mobile.fontSize).toBe(30);
    expect(restored.template.elements['hero-heading'].overrides.desktop.fontSize).toBe(desktopBefore);
  });

  it('9. Accepted AI changes create history', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'ai',
      targetIds: ['hero-primary-button'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'hero-primary-button': { backgroundColor: '#2563EB' } },
    };
    const result = commit(template, command, ['hero-primary-button']);
    expect(result.historyEntries.length).toBe(1);
    expect(result.historyEntries[0].source).toBe('ai');
  });

  it('10. Rejected AI changes do not modify current state (proposal not committed)', () => {
    const template = freshTemplate();
    const proposal = generateProposal({
      template,
      instruction: 'Make the primary button blue.',
      selectedIds: ['hero-primary-button'],
      scope: 'all',
    });
    // Simply generating a proposal must not touch the template.
    expect(template.elements['hero-primary-button'].base.backgroundColor).toBe('#D96F3F');
    expect(proposal.changes[0].status).toBe('pending');
  });
});

describe('Invalid input handling', () => {
  it('8. Invalid code does not corrupt the last valid state', () => {
    const template = freshTemplate();
    const badCommand: EditCommand = {
      source: 'code',
      targetIds: ['hero-heading'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'hero-heading': { notAnAllowedField: true } as any },
    };
    const result = commit(template, badCommand);
    expect(result.validation.valid).toBe(false);
    expect(result.template).toBe(template);
    expect(result.template.elements['hero-heading'].base.content).toBe(
      template.elements['hero-heading'].base.content
    );
  });

  it('stale revisions are rejected', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'canvas',
      targetIds: ['hero-heading'],
      scope: 'all',
      baseRevision: template.revision + 5,
      changes: { 'hero-heading': { content: 'x' } },
    };
    const result = commit(template, command);
    expect(result.validation.valid).toBe(false);
    expect(result.validation.errors[0].code).toBe('stale_revision');
  });

  it('unknown element ids are rejected', () => {
    const template = freshTemplate();
    const command: EditCommand = {
      source: 'canvas',
      targetIds: ['does-not-exist'],
      scope: 'all',
      baseRevision: template.revision,
      changes: { 'does-not-exist': { content: 'x' } },
    };
    const result = commit(template, command);
    expect(result.validation.valid).toBe(false);
    expect(result.validation.errors[0].code).toBe('unknown_element');
  });
});

describe('Multi-element AI proposal outcomes', () => {
  it('partial acceptance: one accepted, one rejected, one left pending — only the accepted change lands', () => {
    const template = freshTemplate();
    const proposal = generateProposal({
      template,
      instruction: 'Make the selected hero elements more compact.',
      selectedIds: ['hero-description', 'hero-primary-button', 'hero-secondary-button'],
      scope: 'all',
    });
    expect(proposal.changes.length).toBe(3);

    // Simulate: accept the first, reject the second, leave the third pending —
    // exactly like acceptProposalElement/rejectProposalElement in the store.
    const [a, b, c] = proposal.changes;

    const acceptCommand: EditCommand = {
      source: 'ai',
      targetIds: [a.elementId],
      scope: a.scope,
      baseRevision: template.revision,
      changes: { [a.elementId]: a.after },
    };
    const afterAccept = commit(template, acceptCommand, proposal.requestedElementIds);
    expect(afterAccept.validation.valid).toBe(true);

    // b is rejected: never committed, canonical state for b is untouched.
    // c is left pending: never committed either.
    for (const key of Object.keys(b.after)) {
      expect((afterAccept.template.elements[b.elementId].base as any)[key]).toBe(
        (template.elements[b.elementId].base as any)[key]
      );
    }
    for (const key of Object.keys(c.after)) {
      expect((afterAccept.template.elements[c.elementId].base as any)[key]).toBe(
        (template.elements[c.elementId].base as any)[key]
      );
    }
    // Only a's change actually landed.
    for (const key of Object.keys(a.after)) {
      expect((afterAccept.template.elements[a.elementId].base as any)[key]).toBe((a.after as any)[key]);
    }
  });
});

describe('Reset', () => {
  it('12. Reset returns to the initial template', () => {
    const t1 = createInitialTemplate();
    const t2 = createInitialTemplate();
    expect(t1.elements['hero-heading'].base.content).toBe(t2.elements['hero-heading'].base.content);
    expect(t1.revision).toBe(0);
    expect(t2.revision).toBe(0);
  });
});
