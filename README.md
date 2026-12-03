# Highlight Todays Date

An [Obsidian](https://obsidian.md) plugin that automatically highlights every occurrence of **today's date** in your notes, so the current day stands out in daily notes, task lists, logs, and meeting notes.

Simple by design -- doesn't do anything else other than highlight today's date.

It works in every view Obsidian offers (Source, Live Preview, and Reading), on both dark and light themes.

Screenshot (The pale yellow highlight is what this plugin adds): 

![dark source view](./screenshots/dark_source.png)

## Features

- Highlights today's date in Live Preview, Source mode, and Reading mode.
- Configurable date format (any moment.js format string, e.g. `DD/MM/YYYY`, `MMM D, YYYY`).
- The date is computed at render time, so the highlight moves to the new day without any manual change.
- Mobile compatible (`isDesktopOnly: false`).

## Installation

1. In Obsidian, go to **Settings → Community plugins**, then enable **Highlight Todays Date**.
2. (optional) Open **Settings → Highlight Todays Date** and set **Date format** to match how dates are written in your notes. The default is `YYYY-MM-DD`.
3. (see it in action) Any text in a note that exactly matches today's formatted date is highlighted.

### Styling

The plugin applies the CSS class `cm-today-highlight` to every match and ships a default style for it in `styles.css`. The background is a pale yellow defined by the plugin variable `--highlight-today-bg`, with hard-coded values for light and dark themes. If that variable is unset, it falls back to Obsidian's global `--text-highlight-bg`:

To customize the look, override the class in a [CSS snippet](https://help.obsidian.md/Extending+Obsidian/CSS+snippets).

| View | Mechanism | Output |
| --- | --- | --- |
| Live Preview / Source mode | CodeMirror 6 `ViewPlugin` that adds mark decorations | `<span class="cm-today-highlight">` |
| Reading mode | Markdown post-processor that wraps matches | `<mark class="cm-today-highlight">` |

The date is computed with [moment.js](https://momentjs.com/docs/#/displaying/format/) (the copy bundled with Obsidian) using a configurable format. The default is `YYYY-MM-DD`.

### Settings

| Setting | Default | Description |
| --- | --- | --- |
| `dateFormat` | `YYYY-MM-DD` | moment.js format string used to build today's date. Editable in the settings tab. |

## Architecture

```mermaid
flowchart TD
    subgraph Plugin["Plugin lifecycle (src/main.ts: HighlightTodayPlugin)"]
        A[onload] --> B[loadSettings]
        A --> C[addSettingTab]
        A --> D[registerEditorExtension]
        A --> E[registerMarkdownPostProcessor]
    end

    subgraph Settings["Settings (src/settings.ts)"]
        S1[(data.json: dateFormat)]
        S2[HighlightTodaySettingTab]
        S2 -->|onChange: saveSettings| S1
        S2 -->|"refreshEditors: dispatch refresh effect"| D
    end

    subgraph Resolver["Date resolver"]
        R["getTodayString(): moment().format(dateFormat)"]
    end

    subgraph Rendering["Rendering engines"]
        subgraph LP["Live Preview / Source mode (src/cm_extension.ts)"]
            H["createTodayHighlighter: CM6 ViewPlugin"]
            H -->|"scan visibleRanges with indexOf"| J["Decoration.mark, class cm-today-highlight"]
        end
        subgraph RM["Reading mode (src/main.ts)"]
            I[TreeWalker over text nodes]
            I -->|"split text node and wrap match"| K["mark element, class cm-today-highlight"]
        end
    end

    B --> S1
    C --> S2
    S1 -->|dateFormat| R
    R -->|today's string| H
    R -->|today's string| I
    D --> H
    E --> I
```

### How it works

1. **`src/main.ts`** defines `HighlightTodayPlugin`. On load it reads the settings, registers the settings tab, and registers two renderers: a CodeMirror 6 editor extension and a Markdown post-processor. `getTodayString()` returns `moment().format(settings.dateFormat)`.
2. **`src/cm_extension.ts`** exports `createTodayHighlighter(getTodayStr)` and the `HIGHLIGHT_CLASS` constant. The function returns a `ViewPlugin` that scans the editor's visible ranges for the date string and builds a `RangeSetBuilder` of `Decoration.mark` entries. Decorations are rebuilt when the document or viewport changes, when the `refreshHighlightEffect` state effect is dispatched, or when the resolved date string changes (for example after midnight).
3. **Reading mode** (in `main.ts`) walks the rendered element's text nodes with a `TreeWalker`. It splits each text node that contains the date and wraps every match in a `<mark>` element.
4. **`src/settings.ts`** defines the `HighlightTodaySettings` interface, `DEFAULT_SETTINGS`, and the settings tab. Changing the format saves the settings and calls `refreshEditors()`, which dispatches `refreshHighlightEffect` to every open Markdown editor so the highlights update immediately.

## Development

Requirements: Node.js and npm.

```bash
npm install        # install dependencies
npm run dev        # esbuild in watch mode, inline sourcemaps, outputs main.js
npm run build      # type-check (tsc --noEmit) and produce a production main.js
```

For live development, clone or symlink this folder into `<your-vault>/.obsidian/plugins/highlight-todays-date/`, run `npm run dev`, and reload Obsidian after changes. The Obsidian and CodeMirror packages are marked external in esbuild, because Obsidian provides them at runtime.

## Known limitations

- Reading mode is only processed when a note is rendered, so a rendered note won't update itself as time progresses (eg: at midnight). This will fix itself if you switch views or reopen the note.
