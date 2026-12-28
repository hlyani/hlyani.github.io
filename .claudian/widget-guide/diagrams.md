# Diagrams

Use inline SVG when placement or emphasis matters. Here the API is the only component the browser talks to directly.

```claudian-widget title="How a browser reaches the database"
<style>
svg { display: block; width: 100%; max-width: 440px; height: auto; margin: auto; color: var(--text-muted); }
rect, line { vector-effect: non-scaling-stroke; }
rect { fill: var(--surface); stroke: var(--border); }
.api { fill: color-mix(in srgb, var(--palette-1) 12%, var(--surface)); stroke: var(--palette-1); }
text { fill: var(--text); font-size: 16px; text-anchor: middle; dominant-baseline: central; }
.sub { fill: var(--text-muted); font-size: 13px; }
line { stroke: currentColor; stroke-width: 1.25; marker-end: url(#arrow); }
</style>
<svg viewBox="0 0 360 68" role="img" aria-labelledby="flow">
  <title id="flow">The browser sends a request to the API, which queries the database.</title>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10Z" fill="currentColor"/>
    </marker>
  </defs>
  <rect x="1" y="4" width="98" height="60" rx="7"/>
  <text x="50" y="25">Browser</text><text class="sub" x="50" y="45">Client</text>
  <line x1="103" y1="34" x2="127" y2="34"/>
  <rect class="api" x="131" y="4" width="98" height="60" rx="7"/>
  <text x="180" y="25" font-weight="600">API</text><text class="sub" x="180" y="45">REST</text>
  <line x1="233" y1="34" x2="257" y2="34"/>
  <rect x="261" y="4" width="98" height="60" rx="7"/>
  <text x="310" y="25">Database</text><text class="sub" x="310" y="45">Postgres</text>
</svg>
```

## Fit the labels first

- Start with a `viewBox` 320–360 units wide and 15–16 unit labels. At 320 px wide, the example renders 16-unit text at about 14 px. Cap the displayed width so labels stay in proportion to the chat.
- Budget roughly half a font size per Latin letter and a full one per CJK character, plus padding. Check wide letters. Center labels on the node. Add a quieter second line only when it supplies useful detail. SVG text needs explicit line breaks with `<tspan x="…" dy="1.2em">`.
- Keep at least 24 units clear for each arrow. For longer labels or more steps, stack nodes vertically or split the flow into stages. Avoid crossing connectors.
- Highlight the step under discussion with an outline and a light tint. Use dashed lines for optional paths and explain the distinction in text. Include the relationship in the SVG title.
