import { create } from 'zustand';
import type {
  AIProposal,
  EditCommand,
  EditScope,
  ElementProperties,
  HistoryEntry,
  Template,
  Viewport,
} from '../model/types';
import { createInitialTemplate } from '../model/initialTemplate';
import { commit, restoreFromHistory } from '../validation/commitPipeline';
import { generateProposal } from '../ai/scenarioEngine';

const STORAGE_KEY = 'scoped-ai-editor:v1';

interface PersistedShape {
  template: Template;
  history: HistoryEntry[];
}

function loadPersisted(): PersistedShape | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedShape;
  } catch {
    return null;
  }
}

function persist(template: Template, history: HistoryEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ template, history }));
  } catch {
    // best-effort; ignore quota errors
  }
}

interface EditorState {
  template: Template;
  history: HistoryEntry[];
  selectedIds: string[];
  activeViewport: Viewport;
  editScope: EditScope;
  activeProposal: AIProposal | null;
  lastCodeEditError: string | null;

  setViewport: (v: Viewport) => void;
  setEditScope: (s: EditScope) => void;
  selectElement: (id: string, additive: boolean) => void;
  clearSelection: () => void;

  applyManualEdit: (targetIds: string[], changes: Partial<ElementProperties>) => void;
  applyCodeEdit: (elementId: string, json: string) => { ok: boolean; error?: string };

  requestAIProposal: (instruction: string) => void;
  acceptProposalElement: (elementId: string) => void;
  rejectProposalElement: (elementId: string) => void;
  dismissProposal: () => void;

  restoreHistoryEntry: (entryId: string) => void;
  resetTemplate: () => void;
}

function persistedOrInitial(): PersistedShape {
  const persisted = loadPersisted();
  if (persisted) return persisted;
  return { template: createInitialTemplate(), history: [] };
}

export const useEditorStore = create<EditorState>((set, get) => {
  const initial = persistedOrInitial();

  return {
    template: initial.template,
    history: initial.history,
    selectedIds: [],
    activeViewport: 'desktop',
    editScope: 'all',
    activeProposal: null,
    lastCodeEditError: null,

    setViewport: (v) => set({ activeViewport: v }),
    setEditScope: (s) => set({ editScope: s }),

    selectElement: (id, additive) =>
      set((state) => {
        if (additive) {
          const already = state.selectedIds.includes(id);
          return {
            selectedIds: already
              ? state.selectedIds.filter((x) => x !== id)
              : [...state.selectedIds, id],
          };
        }
        return { selectedIds: [id] };
      }),

    clearSelection: () => set({ selectedIds: [] }),

    applyManualEdit: (targetIds, changes) => {
      const { template, editScope, history } = get();
      const command: EditCommand = {
        source: 'canvas',
        targetIds,
        scope: editScope,
        baseRevision: template.revision,
        changes: Object.fromEntries(targetIds.map((id) => [id, changes])),
      };
      const result = commit(template, command);
      if (!result.validation.valid) return;
      const nextHistory = [...history, ...result.historyEntries];
      persist(result.template, nextHistory);
      set({ template: result.template, history: nextHistory });
    },

    applyCodeEdit: (elementId, json) => {
      const { template, editScope, history } = get();
      let parsed: any;
      try {
        parsed = JSON.parse(json);
      } catch (e) {
        const msg = 'Invalid JSON — could not parse.';
        set({ lastCodeEditError: msg });
        return { ok: false, error: msg };
      }

      const changes = parsed?.style ?? parsed;
      if (typeof changes !== 'object' || changes === null || Array.isArray(changes)) {
        const msg = 'Invalid payload — expected an object of properties.';
        set({ lastCodeEditError: msg });
        return { ok: false, error: msg };
      }

      const command: EditCommand = {
        source: 'code',
        targetIds: [elementId],
        scope: editScope,
        baseRevision: template.revision,
        changes: { [elementId]: changes },
      };
      const result = commit(template, command);
      if (!result.validation.valid) {
        const msg = result.validation.errors.map((e) => e.message).join(' ');
        set({ lastCodeEditError: msg });
        return { ok: false, error: msg };
      }
      const nextHistory = [...history, ...result.historyEntries];
      persist(result.template, nextHistory);
      set({ template: result.template, history: nextHistory, lastCodeEditError: null });
      return { ok: true };
    },

    requestAIProposal: (instruction) => {
      const { template, selectedIds, editScope } = get();
      const proposal = generateProposal({ template, instruction, selectedIds, scope: editScope });
      set({ activeProposal: proposal });
    },

    acceptProposalElement: (elementId) => {
      const { activeProposal, template, history } = get();
      if (!activeProposal) return;
      const change = activeProposal.changes.find((c) => c.elementId === elementId);
      if (!change || change.status !== 'pending') return;

      const command: EditCommand = {
        source: 'ai',
        targetIds: [elementId],
        scope: change.scope,
        baseRevision: template.revision,
        changes: { [elementId]: change.after },
      };
      const result = commit(template, command, activeProposal.requestedElementIds);
      if (!result.validation.valid) {
        const updated = {
          ...activeProposal,
          changes: activeProposal.changes.map((c) =>
            c.elementId === elementId
              ? { ...c, status: 'invalid' as const, invalidReason: result.validation.errors.map((e) => e.message).join(' ') }
              : c
          ),
        };
        set({ activeProposal: updated });
        return;
      }

      const nextHistory = [...history, ...result.historyEntries];
      persist(result.template, nextHistory);
      const updatedProposal = {
        ...activeProposal,
        changes: activeProposal.changes.map((c) =>
          c.elementId === elementId ? { ...c, status: 'accepted' as const } : c
        ),
      };
      set({ template: result.template, history: nextHistory, activeProposal: updatedProposal });
    },

    rejectProposalElement: (elementId) => {
      const { activeProposal } = get();
      if (!activeProposal) return;
      set({
        activeProposal: {
          ...activeProposal,
          changes: activeProposal.changes.map((c) =>
            c.elementId === elementId ? { ...c, status: 'rejected' as const } : c
          ),
        },
      });
    },

    dismissProposal: () => set({ activeProposal: null }),

    restoreHistoryEntry: (entryId) => {
      const { template, history } = get();
      const entry = history.find((h) => h.id === entryId);
      if (!entry) return;
      const result = restoreFromHistory(template, entry);
      if (!result.validation.valid) return;
      const nextHistory = [...history, ...result.historyEntries];
      persist(result.template, nextHistory);
      set({ template: result.template, history: nextHistory });
    },

    resetTemplate: () => {
      const fresh = createInitialTemplate();
      persist(fresh, []);
      set({ template: fresh, history: [], selectedIds: [], activeProposal: null });
    },
  };
});
