# Custom HTML widgets

## Write the fence

- Put the fence on its own, unindented, with a blank line before and after the block. Open with three backticks followed by `claudian-widget title="Monthly revenue"`. Close on its own line. Use four backticks at both ends if the body contains three.
- Give every widget a short plain-text title without double quotes or backticks. It names the frame for assistive technology. Put any visible heading in the markup.
- Add `libs="chartjs"` to the opening line only when using Chart.js 4 (global `Chart`). It is the only bundled library.
- Write an HTML fragment. Skip `<style>` unless you need custom CSS. Put any styles first, then markup with useful starting values, then a plain inline `<script>` if needed. Omit page wrappers. The reader sees the markup as it streams. Scripts run in order once the fence closes.
- Run setup directly at the end of the script. Scripts run after the widget markup. Find elements by ID or selector because `document.currentScript` can be outside the original container. Attach listeners in the script with `addEventListener`. Inline event handlers can fire during a partial preview.

## Built-in styles

Use these classes first. They work while the widget streams, follow the chat theme and need no setup.

- `w-card` groups controls in a panel. Separate sections with `<hr>`. `w-row` spaces items across a wrapping row. `w-grid` fits as many columns as the width allows.
- Use `w-hero` for one main number, `w-metric` for inline values and `w-caption` for labels or context.
- `w-control` styles a native text input, textarea, slider or select. A slider's track fills to its value by itself. Use native checkboxes and radio buttons or a checkbox with `w-switch`. Always provide a label. Use `w-button` for one primary action. Plain buttons inside `w-card` are secondary.
- `w-tabs` turns direct `<section data-tab="Name">` children into a segmented control (`w-segments`). Use short unique names and label the group with `aria-label`.
- `w-table` aligns the first column left and other columns right. Use native `<details><summary>…</summary>…</details>` for optional detail.
- `w-badge` marks a short status. `w-callout` highlights a note. Set `data-tone` to `success`, `warning` or `danger` only when the meaning is clear. A drop in cost can be good.
- `w-diagram` gives inline SVG rectangles, paths, lines and labels theme colors.
- Helpers generate `w-number` for an editable value and `w-item`, `w-track` and `w-stack` for comparison rows. Let the helpers create these elements.
- `w-bar` highlights one share against a paler track for the rest. Set its only child's width to that percentage and label both parts in text, highlighted share first.
- `w-plot` reserves space for a chart. Put only the canvas inside. Doughnuts generate an interactive `w-legend` beside it, or below it when space is tight.

## Make the answer easy to see

- Emphasize one number, comparison or path. Use a short visible label with units and a quieter line of context. Skip a heading if the surrounding reply already supplies it.
- Start with one column at 320 px. Let rows wrap, set `min-width: 0` on flexible children, and stack controls before shrinking labels.
- Claudian hides scrollbars inside widgets. Let content grow vertically and avoid nested scrolling. If a wide table must scroll, use an `overflow-x: auto` wrapper and add a visible hint that more columns are available.
- Keep the background transparent. Charts and diagrams can sit directly on the page. When controls need grouping, use one `w-card`. Use spacing and alignment within it. Skip nested cards, decorative gradients and edge shadows.
- Inherit the chat font and size. Use `em` for relative sizes, about `0.81em` for secondary labels and weight 600 for emphasis. Use `font: inherit` on controls and `font-variant-numeric: tabular-nums` on changing values.
- Keep essential information visible without hover or color cues. Use native controls, label inputs, give buttons action names and `type="button"`, and keep keyboard focus visible. Use motion only to explain a change and honor reduced motion.

## Theme

Use the supplied light or dark theme by default. If the reader requests specific brand colors, choose contrasting foreground and background pairs.

| Variable | Use |
|---|---|
| `--radius` | Obsidian corner radius. Fall back to 8px. |
| `--text`, `--text-muted`, `--text-faint` | Main text, supporting labels, nonessential hints |
| `--surface` | Opaque fill for panels and tooltips |
| `--surface-raised` | Table stripes and grouped areas |
| `--border` | Separation, even when the two surfaces look alike |
| `--accent`, `--text-on-accent` | The reader's Obsidian accent, for a single highlight. Built-in controls use `--text`. |
| `--palette-1` … `--palette-6` | Data series in order (blue, orange, cyan, red, purple, green). Keep the order so neighbors stay distinct for color-blind readers. |
| `--font`, `--font-mono`, `--font-size` | Chat fonts and base size. The body already uses the chat font and size. |

In scripts, read them with `getComputedStyle(document.documentElement).getPropertyValue('--palette-1').trim()`. The result can be `rgb(...)` or `color(...)`. Never append hex opacity digits. For a CSS or SVG tint use `color-mix(in srgb, var(--palette-1) 15%, var(--surface))` and keep labels in `--text`.

## Check before sending

- Height follows content up to 2000 px. Aim for 200–500 px for most widgets. Keep content in normal flow so the frame measures it. Avoid page heights based on `vh`, `100%` or `innerHeight`. Floating details may clip at the edges.
- Keep data and scripts inline. Use `data:` for small images. The sandbox has no access to the Vault, Obsidian or chat. Avoid network requests, external assets, storage, cookies, frames, links, navigation, dialogs, downloads, form submission, `eval` and `new Function`.
- Check IDs, units, long labels and extreme inputs. Script errors appear below the widget. Built-in tabs and calculator inputs survive frame reloads while mounted. Custom scripts start over. Choose defaults for every load. The reader can reset a widget to its defaults. Keep results in visible text. The widget cannot send messages or write notes.
