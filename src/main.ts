import { MarkdownView, Plugin, moment } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { HighlightTodaySettings, DEFAULT_SETTINGS, HighlightTodaySettingTab } from "./settings";
import { createTodayHighlighter, refreshHighlightEffect, HIGHLIGHT_CLASS } from "./cm_extension";

// Obsidian's typings declare `moment` as a namespace import, which TypeScript
// (with esModuleInterop, always on in TS 7) treats as non-callable. At runtime it
// is the bundled moment.js function, so describe just the part we use.
const momentNow = moment as unknown as () => { format(fmt: string): string };

export default class HighlightTodayPlugin extends Plugin {
  settings!: HighlightTodaySettings;

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new HighlightTodaySettingTab(this.app, this));

    // Register CodeMirror 6 extension for Live Preview / Source Mode
    this.registerEditorExtension([
      createTodayHighlighter(() => this.getTodayString())
    ]);

    // Register Markdown Post-Processor for Reading Mode
    this.registerMarkdownPostProcessor((el) => {
      const todayStr = this.getTodayString();
      if (!todayStr) return;

      const walker = activeDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodesToReplace: Text[] = [];

      let currentNode = walker.nextNode();
      while (currentNode) {
        if (currentNode.nodeValue?.includes(todayStr)) {
          nodesToReplace.push(currentNode as Text);
        }
        currentNode = walker.nextNode();
      }

      for (const node of nodesToReplace) {
        const parent = node.parentNode;
        if (!parent) continue;

        // Split the text node around every match and wrap each match in <mark>.
        const text = node.nodeValue || "";
        const fragment = createFragment();
        let cursor = 0;
        let idx = text.indexOf(todayStr);

        while (idx !== -1) {
          if (idx > cursor) {
            fragment.appendChild(activeDocument.createTextNode(text.substring(cursor, idx)));
          }
          fragment.appendChild(createEl("mark", { cls: HIGHLIGHT_CLASS, text: todayStr }));

          cursor = idx + todayStr.length;
          idx = text.indexOf(todayStr, cursor);
        }
        if (cursor < text.length) {
          fragment.appendChild(activeDocument.createTextNode(text.substring(cursor)));
        }

        parent.replaceChild(fragment, node);
      }
    });
  }

  getTodayString(): string {
    return momentNow().format(this.settings.dateFormat);
  }

  /** Force every open editor to rebuild its highlight decorations. */
  refreshEditors() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) return;
      // `cm` is the underlying CodeMirror 6 EditorView; it isn't in Obsidian's public typings.
      const cm = (leaf.view.editor as unknown as { cm?: EditorView }).cm;
      cm?.dispatch({ effects: refreshHighlightEffect.of(null) });
    });
  }

  async loadSettings() {
    // loadData() is typed `any`; it resolves to null when no data file exists yet.
    const saved = (await this.loadData()) as Partial<HighlightTodaySettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved);
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}