import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { isWordCorrect, onSpellCheckerReady } from './spellCheck';

const spellCheckKey = new PluginKey('spell-check');

function decorationsFor(doc: Parameters<typeof DecorationSet.create>[0]) {
  const decorations: Decoration[] = [];
  doc.descendants((node, position) => {
    if (!node.isText || !node.text) return;
    const words = /[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+/g;
    let match: RegExpExecArray | null;
    while ((match = words.exec(node.text)) !== null) {
      if (!isWordCorrect(match[0])) decorations.push(Decoration.inline(position + match.index, position + match.index + match[0].length, { class: 'spell-error' }));
    }
  });
  return DecorationSet.create(doc, decorations);
}

export const SpellCheckExtension = Extension.create({
  name: 'spell-check',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: spellCheckKey,
      state: {
        init: (_, state) => decorationsFor(state.doc),
        apply: (transaction, oldDecorations) => transaction.docChanged || transaction.getMeta(spellCheckKey) === 'refresh' ? decorationsFor(transaction.doc) : oldDecorations.map(transaction.mapping, transaction.doc),
      },
      props: { decorations: (state) => spellCheckKey.getState(state) },
      view: (view) => {
        const unsubscribe = onSpellCheckerReady(() => view.dispatch(view.state.tr.setMeta(spellCheckKey, 'refresh')));
        return { destroy: unsubscribe };
      },
    })];
  },
});
