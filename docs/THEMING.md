# Theming

`@jsonschema-editor/vue/style.css` and `@jsonschema-editor/react/style.css` define these tokens on form and editor roots:

| Token | Default | Role |
| --- | --- | --- |
| `--jse-text` | `#1f2937` | Body text |
| `--jse-text-muted` | `#6b7280` | Secondary text |
| `--jse-muted` | `#64748b` | Hints |
| `--jse-border` | `#d1d5db` | Borders |
| `--jse-surface` | `#fff` | Control background |
| `--jse-surface-muted` | `#f4f4f4` | Muted surfaces |
| `--jse-bg` | `#f8fafc` | Page / panel background |
| `--jse-accent` | `#2563eb` | Links and emphasis |
| `--jse-hover` | `#f3f4f6` | Hover background |
| `--jse-danger` | `#b91c1c` | Errors |

Override tokens on a host wrapper:

```css
.my-app {
  --jse-accent: #0f766e;
  --jse-border: #99f6e4;
}
```

Extension packages may add field-specific tokens such as `--jse-rating-fill` and `--jse-progress-thumb`.
