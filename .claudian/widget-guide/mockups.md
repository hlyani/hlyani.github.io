# Mockups

Sketch only the part of the interface the reader is deciding about. Use realistic sample content and label the sketch visibly. This example lets a settings row wrap when the action no longer fits beside the description.

```claudian-widget title="Sketch of export settings"
<div class="w-caption">Sketch · Export settings</div>
<div class="w-card">
  <div class="w-row">
    <div>Export folder<div class="w-caption">Atlas / Reports</div></div>
    <button type="button" disabled>Change</button>
  </div>
  <hr>
  <div class="w-row">
    <div>Export notes<div class="w-caption">12 notes changed</div></div>
    <button type="button" class="w-button" disabled>Export</button>
  </div>
</div>
```

Use HTML and CSS alone for a static sketch. Reserve `w-button` for the primary action. Disable illustrative controls and omit window chrome. If the reader wants to try an interaction, use `explainers.md` and make clear which changes last only in the preview.
