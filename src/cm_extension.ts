import { ViewPlugin, DecorationSet, Decoration, ViewUpdate, EditorView } from "@codemirror/view";
import { RangeSetBuilder, StateEffect } from "@codemirror/state";

/** CSS class applied to every highlighted match (styled in styles.css). */
export const HIGHLIGHT_CLASS = "cm-today-highlight";

/** Dispatch this effect to an editor to force the highlighter to rebuild its decorations. */
export const refreshHighlightEffect = StateEffect.define<null>();

export function createTodayHighlighter(getTodayStr: () => string) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      target: string;

      constructor(view: EditorView) {
        this.target = getTodayStr();
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate) {
        const target = getTodayStr();
        const forced = update.transactions.some((tr) =>
          tr.effects.some((e) => e.is(refreshHighlightEffect))
        );

        // Rebuild on edits/scrolling, on an explicit refresh (settings change),
        // or when the date itself has changed (e.g. midnight rollover).
        if (update.docChanged || update.viewportChanged || forced || target !== this.target) {
          this.target = target;
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        const target = this.target;
        if (!target) return Decoration.none;

        const mark = Decoration.mark({ class: HIGHLIGHT_CLASS });

        for (const { from, to } of view.visibleRanges) {
          const text = view.state.doc.sliceString(from, to);
          let matchIndex = text.indexOf(target);

          while (matchIndex !== -1) {
            const start = from + matchIndex;
            const end = start + target.length;
            builder.add(start, end, mark);
            matchIndex = text.indexOf(target, matchIndex + target.length);
          }
        }

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations
    }
  );
}