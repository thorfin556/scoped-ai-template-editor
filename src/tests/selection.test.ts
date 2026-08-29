import { describe, expect, it, beforeEach, vi } from 'vitest';

describe('Selection', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('single click selects exactly one element, replacing any prior selection', async () => {
    const { useEditorStore } = await import('../store/useEditorStore');
    useEditorStore.getState().selectElement('hero-heading', false);
    expect(useEditorStore.getState().selectedIds).toEqual(['hero-heading']);

    useEditorStore.getState().selectElement('hero-description', false);
    expect(useEditorStore.getState().selectedIds).toEqual(['hero-description']);
  });

  it('additive (shift/ctrl/cmd) selection adds to the current selection without replacing it', async () => {
    const { useEditorStore } = await import('../store/useEditorStore');
    useEditorStore.getState().selectElement('hero-heading', false);
    useEditorStore.getState().selectElement('hero-description', true);
    useEditorStore.getState().selectElement('hero-primary-button', true);

    expect(useEditorStore.getState().selectedIds).toEqual([
      'hero-heading',
      'hero-description',
      'hero-primary-button',
    ]);
  });

  it('additive click on an already-selected element deselects just that element', async () => {
    const { useEditorStore } = await import('../store/useEditorStore');
    useEditorStore.getState().selectElement('hero-heading', false);
    useEditorStore.getState().selectElement('hero-description', true);
    useEditorStore.getState().selectElement('hero-heading', true);

    expect(useEditorStore.getState().selectedIds).toEqual(['hero-description']);
  });

  it('clearSelection empties the selection entirely', async () => {
    const { useEditorStore } = await import('../store/useEditorStore');
    useEditorStore.getState().selectElement('hero-heading', false);
    useEditorStore.getState().selectElement('hero-description', true);
    useEditorStore.getState().clearSelection();

    expect(useEditorStore.getState().selectedIds).toEqual([]);
  });

  it('selection is tracked by stable element id, unaffected by unrelated template edits', async () => {
    const { useEditorStore } = await import('../store/useEditorStore');
    useEditorStore.getState().selectElement('hero-heading', false);
    useEditorStore.getState().applyManualEdit(['hero-heading'], { content: 'Edited while selected' });

    // The same id remains selected after the element's content changes —
    // selection is not derived from content, DOM position, or CSS.
    expect(useEditorStore.getState().selectedIds).toEqual(['hero-heading']);
    expect(useEditorStore.getState().template.elements['hero-heading'].base.content).toBe(
      'Edited while selected'
    );
  });
});
