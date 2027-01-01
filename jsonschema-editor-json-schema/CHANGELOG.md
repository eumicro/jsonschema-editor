# @jsonschema-editor/json-schema

## 0.5.0

### Minor Changes

- Let array items use existing definitions, keep a separate layout for each reused definition, and remove the domain-specific relation-reference type from the published packages.

## 0.4.1

### Patch Changes

- Register built-in schema keyword strategies explicitly so production bundles keep the attribute dialog fields such as enum, default, minimum and maximum.

## 0.4.0

### Minor Changes

- Add conditional field properties with JSON Schema if/then/else, including a Rules tab and runtime evaluation in forms.

## 0.3.1

### Patch Changes

- Safely read and write own JSON instance properties, including in computed form data.

## 0.3.0

### Minor Changes

- Resolve schema keywords through strategies, edit enum values as tags, choose formats from a combobox with preview, register format plugins, and show the color picker only in the test form.

## 0.2.0

### Minor Changes

- Evaluate UI Schema rules at runtime, roundtrip additional JSON Schema keywords, add React relation controls, and share editor helpers from the model packages.

## 0.1.18

### Patch Changes

- Proxy-safe `cloneJsonCompatible` for schema/UI attribute clones (fixes Vue Proxy `structuredClone` failures). Restore `x-relation-reference` / `x-relation-snapshot` APIs and Vue relation form controls.

## 0.1.17

### Patch Changes

- 0498a62: Add schema editor `readonly` mode, boolean `x-switch` custom field, and polished checkbox/switch atoms. Also fix Vue categorization tab styles so they match React.

## 0.1.16

## 0.1.15

### Patch Changes

- Point package homepage and READMEs at the live demo site.

## 0.1.14

### Patch Changes

- Add PayPal funding metadata for npm and GitHub Sponsors button.

## 0.1.13

### Patch Changes

- e6f719d: Add built-in locales (fr, it, pl, uk, ru, zh, ja), rating/progress-bar/date-today field extensions, computed sync helpers, and example-site UX (low-code hero, multilingual get-started, scrollable form-data panel).

## 0.1.12

### Patch Changes

- 9d3c43c: UI layout palette drag-and-drop, control scope suggestions, and Category/Step label editing in Vue and React editors.
