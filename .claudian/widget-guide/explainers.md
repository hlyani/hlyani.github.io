# Interactive explainers

For a single slider use `widget.slider` from the quick start. For two or three related inputs use `widget.calculator` in an inline script. Each key names a value in the calculation. Give a range the usual slider options or provide an array of `choices` and a matching initial `value`. Choices can be numbers or strings. The result has the same fields as `widget.slider`.

```claudian-widget title="Growth of a 1000 dollar deposit"
<script>
widget.calculator({
  years: {label:'Term', choices:[5,10,20], value:10, unit:' yr'},
  rate: {label:'Annual rate', min:0, max:12, step:0.1, value:6.5, unit:'%'}
}, ({years, rate}) => {
  const balance = 1000 * (1 + rate / 100) ** years;
  return {label:years + '-year balance', value:widget.format(Math.round(balance), 'USD')};
});
</script>
```

## Custom controls

For custom controls, adapt this full example. Let the reader change one assumption and see both the result and what drives it. Start with a useful example. Here the deposit stays fixed. The bar shows how much of the final balance comes from interest.

```claudian-widget title="Ten years of compound interest"
<div class="w-card">
  <div class="w-row">
    <label for="rate">Annual rate</label>
    <output class="w-metric" for="rate" id="percent">5%</output>
  </div>
  <input class="w-control" id="rate" type="range" min="0" max="15" step="0.5" value="5">
  <hr>
  <div class="w-caption">10-year balance in USD, compounded annually</div>
  <output class="w-hero" for="rate" id="total">$1,629</output>
  <div class="w-bar" aria-hidden="true"><div id="interest" style="width: 38.61%"></div></div>
  <div class="w-row w-caption"><span>Interest <span id="gain">$629</span></span><span>Deposit $1,000</span></div>
</div>
<script>
const byId = id => document.getElementById(id);
const rate = byId('rate');
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
}).format;
function render() {
  const r = rate.valueAsNumber;
  const total = 1000 * (1 + r / 100) ** 10;
  byId('percent').value = r + '%';
  byId('total').value = usd(total);
  byId('gain').textContent = usd(total - 1000);
  byId('interest').style.width = ((total - 1000) / total * 100) + '%';
}
rate.addEventListener('input', render);
render();
</script>
```

## Adapt it

- Match the starting HTML to the first render. Read current inputs in one function and update just the outputs and marks. Keep the controls in place so dragging and keyboard focus survive each update. Test both ends of the range.
- With several inputs, offer presets or a reset button. Set the values and call `render()`. Keep native focus rings or add a clear `:focus-visible` outline.
- For a live chart, add `libs="chartjs"` and save `const chart = widget.chart(id, options)` once as in `charts.md`. Inside `render()` set `chart.data.datasets[0].data` to the new values and call `chart.update('none')`. Update the visible takeaway and units to match.

## Motion and drawing

- Prefer SVG for a few shapes. For custom canvas drawing, scale the backing store by `devicePixelRatio` and redraw on container resize with `ResizeObserver`.
- Use `requestAnimationFrame` while something changes. Bound the work per frame and stop when idle. Provide play and pause for longer sequences. Show the end state immediately when `matchMedia('(prefers-reduced-motion: reduce)').matches`.
