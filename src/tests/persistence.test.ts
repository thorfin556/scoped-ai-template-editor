import { describe, expect, it, beforeEach, vi } from 'vitest';

describe('Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('11. Edit -> persist -> reload -> verify: template and history survive store rehydration', async () => {
    const { useEditorStore: store1 } = await import('../store/useEditorStore');

    // Perform a real edit through the same pipeline the UI uses.
    store1.getState().applyManualEdit(['hero-heading'], { content: 'Persisted content' });
    // A second edit, scoped to mobile only, to prove overrides also survive.
    store1.getState().setEditScope('mobile');
    store1.getState().applyManualEdit(['hero-description'], { fontSize: 11 });

    const revisionBeforeReload = store1.getState().template.revision;
    const historyLengthBeforeReload = store1.getState().history.length;
    expect(store1.getState().template.elements['hero-heading'].base.content).toBe('Persisted content');
    expect(store1.getState().template.elements['hero-description'].overrides.mobile.fontSize).toBe(11);

    // Simulate a full page reload: fresh module graph, store re-initializes and
    // must rehydrate exclusively from localStorage (not from createInitialTemplate()).
    vi.resetModules();
    const { useEditorStore: store2 } = await import('../store/useEditorStore');

    expect(store2.getState().template.elements['hero-heading'].base.content).toBe('Persisted content');
    expect(store2.getState().template.elements['hero-description'].overrides.mobile.fontSize).toBe(11);
    expect(store2.getState().template.elements['hero-description'].overrides.desktop.fontSize).toBeUndefined();
    expect(store2.getState().template.revision).toBe(revisionBeforeReload);
    expect(store2.getState().history.length).toBe(historyLengthBeforeReload);
  });

  it('12. Reset clears persisted state, restores initial template, and clears history', async () => {
    const { useEditorStore: store1 } = await import('../store/useEditorStore');
    store1.getState().applyManualEdit(['hero-heading'], { content: 'Will be reset away' });
    expect(store1.getState().history.length).toBeGreaterThan(0);

    store1.getState().resetTemplate();

    expect(store1.getState().template.elements['hero-heading'].base.content).not.toBe('Will be reset away');
    expect(store1.getState().history.length).toBe(0);
    expect(store1.getState().selectedIds.length).toBe(0);

    // Rehydrating a fresh store after reset must load the *reset* state from
    // localStorage, not the pre-reset edited state.
    vi.resetModules();
    const { useEditorStore: store2 } = await import('../store/useEditorStore');
    expect(store2.getState().template.elements['hero-heading'].base.content).not.toBe('Will be reset away');
    expect(store2.getState().history.length).toBe(0);
  });
});
