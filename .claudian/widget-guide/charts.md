# Charts

## Comparing categories

Use HTML rows to keep long labels and exact values visible while streaming. Supply rows in the desired order. Use plain numbers without commas or units in `data-value` and `data-target`. Put the unit on the group. For share bars or doughnuts, use at most six colors. Combine smaller categories only when that preserves the answer. No library is needed for rows.

```claudian-widget title="Change in project hours since last month"
<div class="w-caption">Hours compared with last month</div>
<div data-bars="change" data-unit=" h">
  <div data-value="11">Sync reliability</div>
  <div data-value="-8">Mobile polish</div>
  <div data-value="0">Documentation</div>
</div>
```

- `rank` uses a shared zero baseline for nonnegative values. For a reference, put `data-target-label="Budget"` on the group and `data-target="40"` on each relevant row.
- `change` shows signed differences. Name the baseline in a visible caption and supply the differences as numbers.
- `share` shows a stacked bar and labeled percentages for nonnegative parts of one total. Use the raw amounts. A zero total has no percentages.

## Charts with axes or slices

For a fixed line or bar use `canvas[data-chart]` from the quick start. Use `widget.chart` to update a series from code. Include `libs="chartjs"` in the fence. The helper handles sizing, colors, fonts, axes, hover values and accessible text. Show the takeaway while the chart loads.

```claudian-widget title="Monthly revenue in US dollars" libs="chartjs"
<div class="w-caption">June revenue · USD</div>
<div class="w-hero">$24,000</div>
<div class="w-caption">Double January's $12,000</div>
<div class="w-plot"><canvas id="revenue" aria-label="Monthly revenue"></canvas></div>
<script>
widget.chart('revenue', {
  type: 'line',
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  values: [12000, 15000, 14000, 19000, 23000, 24000],
  format: 'USD'
});
</script>
```

- Pass the canvas ID without `#`. The `w-plot` wrapper reserves 190–280 px, depending on width, and more in the expanded view. A bare canvas gets a wrapper when the script runs.
- Choose `type: 'line'` for trends or `type: 'bar'` for categories and discrete periods. Supply short `labels` and one numeric entry in `values` per label. Bars start at zero.
- Omit `format` for plain numbers. Pass a currency code like `'EUR'` or a function like `n => n + ' ms'` for other units. Large axis labels can shorten to $25K. Hover for the full value.
- Save the returned Chart instance to update it from controls as in `explainers.md`. The text alternative updates with the chart. Keep any visible summary in sync too.
- Use the supplied data, label illustrative values and round only for display.

## Multiple series and composition

```claudian-widget title="Project hours by month" libs="chartjs"
<canvas data-chart="bar" data-labels="Editor,Search,Sync" data-unit=" h"
  data-series='[{"label":"This month","values":[36,29,22]},{"label":"Last month","values":[28,34,11]}]'></canvas>
```

For grouped bars, lines or filled areas use `bar`, `line` or `area` with `data-series` in place of `data-values`. Give each series a short label and a number per category. The same array works as `series` in `widget.chart`. Use `stacked` only when the series add up meaningfully. Use `doughnut` with one nonnegative `data-values` list for a few shares. Its legend shows amounts and percentages of the visible total. Readers can toggle each slice.

## Custom charts

Use `new Chart(canvas, config)` directly for custom horizontal bars, scatter plots or custom scales. Give the canvas a dedicated `w-plot` parent, set `maintainAspectRatio: false` and color the data with the palette tokens. Fonts, text, grid, legend and tooltips already follow the theme. Label the canvas and include the key values in text.

- Use category labels for evenly spaced dates. For uneven dates, use numeric timestamps on a `linear` x-axis and format ticks and tooltips as dates. The bundle has no date adapter for `time` scales.
- For long names use `indexAxis: 'y'`, allow about 28 px per row plus 40 px for the axis and wrap labels with arrays of lines. Start bars at zero.
- Use one palette color per series, distinguish overlapping lines with dashes or point shapes and put the legend below the plot. Mute context series to emphasize one trend.
