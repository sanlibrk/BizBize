type Draft = Readonly<{ text: string }>;
const empty: Draft = Object.freeze({ text: '' });

/** One volatile draft per active account/pair scope. Never written to disk or the network. */
export function createChatDraft() {
  let activeScope: string | undefined;
  let draft = empty;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(listener => listener());
  return {
    setScope(next: string | undefined) {
      if (next === activeScope) return;
      activeScope = next;
      draft = empty;
      emit();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    read(scope: string | undefined): Draft {
      return scope !== undefined && scope === activeScope ? draft : empty;
    },
    write(scope: string | undefined, text: string) {
      if (scope === undefined || scope !== activeScope || text === draft.text) return;
      draft = { text: text.slice(0, 2000) };
      emit();
    },
    clearSent(scope: string | undefined, sent: Draft) {
      if (scope === undefined || scope !== activeScope || draft !== sent) return;
      draft = empty;
      emit();
    },
  };
}
