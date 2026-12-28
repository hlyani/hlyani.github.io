# Claudian widgets

Use a widget when a visual comparison or changing an input helps answer the question. Give the takeaway in the reply. Use Markdown for a few exact values and Mermaid for a simple flow.

Leave each fence unindented, with a blank line before and after the block. A short plain-text title without quotes or backticks names the frame for assistive technology. Keep data inline. Network requests fail and interactions stay local.

In Obsidian notes, widgets run in Reading view and Live Preview. Keep widget blocks outside lists, blockquotes and callouts so they render in both views. The note stores the widget code and its default values. If the user wants to paste a widget themselves, suggest **Copy for note** in the chat widget toolbar.

## Choose the view by question

Follow the reader's requested format. Otherwise, choose the view that answers their question. For example, a single log of project hours supports all these views.

| Question | View |
|---|---|
| Which projects took the most hours? | Rank projects by hours with horizontal bars. Use `data-bars="rank"` for long names. |
| How did we split our time? | If the categories divide one total without overlap, use a stacked bar with `data-bars="share"` or `data-share` for two parts. |
| How do this month and last month compare? | Show both values side by side per project, using grouped bars or a table. |
| Which projects gained or lost hours? | Plot signed changes around zero with `data-bars="change"`. Name the baseline, e.g. +4 h since last month. |
| Are we within budget? | Use `data-bars="rank" data-target-label="Budget"` on the group and `data-target` on each row for the marker. |
| How did hours trend over time? | Use a line with dates in order. |

At 320 px, keep names and key values readable without hover. Wrap long labels and show zero values explicitly. For comparison rows, multiple series or custom charts, read `charts.md`.

## Number and chart

```claudian-widget title="Monthly revenue in US dollars" libs="chartjs"
<div data-kpi="June revenue · USD" data-note="Double January's $12,000">$24,000</div>
<canvas data-chart="line" data-labels="Jan,Feb,Mar,Apr,May,Jun" data-values="12000,15000,14000,19000,23000,24000" data-format="USD" aria-label="Monthly revenue"></canvas>
```

- Put the answer first. A `data-kpi` div takes a label, plain text value and optional note. Add a labeled `data-delta="+12% vs May"` or a small `data-sparkline="12,15,14,19,23,24"` when useful. Group several in `<div class="w-grid">`.
- For one series with evenly spaced labels, use `data-chart="line"` or `data-chart="bar"` with `libs="chartjs"`. Give one raw number per label. Omit `data-format` for plain numbers, give a currency code, or use `data-unit=" ms"` for a suffix. For labels with commas use `data-labels='["1,000","2,000"]'`.
- Color custom markup with the theme variables: `var(--palette-1)` to `var(--palette-6)` for data, then `--text`, `--text-muted`, `--border` and `--surface`. For a fill with a label on it use `color-mix(in srgb, var(--palette-1) 22%, var(--surface))` and keep the label in `--text`. Fixed colors and `px` font sizes ignore the reader's theme and text size.
- Markup previews as you write. Charts and scripts run once the fence closes. Label illustrative data and keep units visible.

## Switch views and show a share

```claudian-widget title="Plan pricing"
<div class="w-tabs">
  <section data-tab="Monthly"><div data-kpi="Per month">$12</div></section>
  <section data-tab="Annual">
    <div data-kpi="Per year">$120</div>
    <div data-share="16.67" data-left="Save $24" data-right="Pay $120"></div>
  </section>
</div>
```

Each direct section becomes a view. Use short labels. Keep values that readers need to compare visible together. The first opens by default. A `data-share` div works anywhere. Supply a percentage from 0 to 100 and label both parts, highlighted share first.

## Live calculation

```claudian-widget title="Ten years of compound interest"
<script>
const usd = n => widget.format(Math.round(n), 'USD');
widget.slider({label:'Annual rate', value:5, max:15, step:0.5, unit:'%'}, r => {
  const total = 1000 * (1 + r/100) ** 10;
  return {label:'10-year balance in USD, compounded annually', value:usd(total),
    share:100*(total-1000)/total, left:'Interest '+usd(total-1000), right:'Deposit $1,000'};
});
</script>
```

Call `widget.slider` directly in the inline script where the card should appear. Set `label` and `value`. Defaults are `min:0, max:100, step:1` and no unit. Return a label and value, optionally a note and the three share fields. Check both endpoints. Round only for display. For several inputs or selectable presets, see `widget.calculator` in `explainers.md`.

## Custom HTML

For custom work read `html.md` for built-in classes, theme and sandbox rules. Examples in this folder include `charts.md` for Chart.js and updates, `diagrams.md` for SVG, `explainers.md` for custom controls or `mockups.md` for interface sketches.
