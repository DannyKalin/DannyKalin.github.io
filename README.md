# Danny Kalin · Product design portfolio

[Portfolio](https://dannykalin.github.io/) · [Design system](https://dannykalin.github.io/design-system.html)

Open index.html locally or serve the project root using a static server. GitHub Pages serves the root of main.

## Vine

Open design-system.html and choose Copy HTML next to a component, or select a token row to copy its var() reference.

## Integration

Copy components.css, tokens.css and assets/ together. Load the stylesheet once.

```html
<link rel="stylesheet" href="/vine/components.css">
```

Use a dark parent with background var(--canvas) and color var(--dk-text-primary). Replace the sample destinations, labels and image paths. Set image alt text when the image adds information beyond the title. The preview scripts, sample dialogs and preview.css are only for the catalog.

| Component | Usage |
| --- | --- |
| .v-nav | Set aria-current="page" on the current link. Each link has default, hover and keyboard focus appearances. |
| .v-button | Native button. Bind your action and use disabled for unavailable actions. Hover, keyboard focus and pressed styles respond to browser events. |
| .v-badge | Set data-tone to red, yellow or green. Include a text status. |
| .v-work | Link with a responsive cover and wrapping metadata. Remove data-current from .v-date for past work. |
| .v-lab | Link with a badge, heading and three-line summary. Use an appropriate heading level for your page. |

Use data-state only to pin a state in a visual test. Both cards expose their hover treatment on keyboard focus.

## Tokens

The source is [Unique vine in Paper](https://app.paper.design/file/01MASZ41Y0HHT9KXZXD0Q5AQWC/Pa1). tokens.css contains 150 file variables and 24 implementation roles. Each spacing step is 4px. Color aliases resolve to OKLCH. The border uses relative OKLCH for 10% alpha. Original Paper names, including dk-bacground, are preserved. The Figtree font files are bundled under the license in assets/LICENSE. The sample photo comes from Paper's flowers.webp.

After editing tokens.css, run `node catalog.mjs` to refresh the searchable preview.
