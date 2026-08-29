import { useState } from 'react';
import { TopBar } from './components/layout/TopBar';
import { Canvas } from './components/canvas/Canvas';
import { SelectionPanel } from './components/editor/SelectionPanel';
import { PropertiesPanel } from './components/editor/PropertiesPanel';
import { AIPanel } from './components/editor/AIPanel';
import { CodeEditorPanel } from './components/codeEditor/CodeEditorPanel';
import { HistoryPanel } from './components/editor/HistoryPanel';

type BottomTab = 'ai' | 'code' | 'history';

const TAB_LABELS: Record<BottomTab, string> = {
  ai: 'AI Edit',
  code: 'Code',
  history: 'History',
};

function App() {
  const [tab, setTab] = useState<BottomTab>('ai');

  return (
    <div className="h-full flex flex-col min-w-0">
      <TopBar />
      <div className="flex-1 flex overflow-hidden min-w-0">
        <aside className="w-52 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] p-3 overflow-auto">
          <SelectionPanel />
        </aside>

        <Canvas />

        <aside className="w-80 shrink-0 border-l border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[var(--color-border)] overflow-auto">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-3">Inspector</h2>
            <PropertiesPanel />
          </div>

          <div role="tablist" aria-label="Editing tools" className="flex border-b border-[var(--color-border)] shrink-0">
            {(Object.keys(TAB_LABELS) as BottomTab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={
                  'flex-1 text-xs font-medium uppercase tracking-wide py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ' +
                  (tab === t
                    ? 'text-[var(--color-accent)] border-b-2 border-[var(--color-accent)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]')
                }
              >
                {TAB_LABELS[t]}
              </button>
            ))}
          </div>

          <div role="tabpanel" className="p-4 overflow-auto flex-1 min-h-0">
            {tab === 'ai' && <AIPanel />}
            {tab === 'code' && <CodeEditorPanel />}
            {tab === 'history' && <HistoryPanel />}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
