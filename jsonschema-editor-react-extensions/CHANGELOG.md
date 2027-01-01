# @jsonschema-editor/react-extensions

## 0.5.0

### Minor Changes

- Let array items use existing definitions, keep a separate layout for each reused definition, and remove the domain-specific relation-reference type from the published packages.

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.5.0
  - @jsonschema-editor/json-schema-extensions@0.5.0
  - @jsonschema-editor/ui-schema@0.5.0
  - @jsonschema-editor/react@0.5.0

## 0.4.1

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.4.1
  - @jsonschema-editor/json-schema-extensions@0.4.1
  - @jsonschema-editor/react@0.4.1
  - @jsonschema-editor/ui-schema@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.4.0
  - @jsonschema-editor/ui-schema@0.4.0
  - @jsonschema-editor/react@0.4.0
  - @jsonschema-editor/json-schema-extensions@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.3.1
  - @jsonschema-editor/json-schema-extensions@0.3.1
  - @jsonschema-editor/react@0.3.1
  - @jsonschema-editor/ui-schema@0.3.1

## 0.3.0

### Minor Changes

- Resolve schema keywords through strategies, edit enum values as tags, choose formats from a combobox with preview, register format plugins, and show the color picker only in the test form.

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.3.0
  - @jsonschema-editor/json-schema-extensions@0.3.0
  - @jsonschema-editor/ui-schema@0.3.0
  - @jsonschema-editor/react@0.3.0

## 0.2.0

### Minor Changes

- Evaluate UI Schema rules at runtime, roundtrip additional JSON Schema keywords, add React relation controls, and share editor helpers from the model packages.

### Patch Changes

- Updated dependencies
  - @jsonschema-editor/json-schema@0.2.0
  - @jsonschema-editor/json-schema-extensions@0.2.0
  - @jsonschema-editor/ui-schema@0.2.0
  - @jsonschema-editor/react@0.2.0

## 0.1.18

### Patch Changes

- Proxy-safe `cloneJsonCompatible` for schema/UI attribute clones (fixes Vue Proxy `structuredClone` failures). Restore `x-relation-reference` / `x-relation-snapshot` APIs and Vue relation form controls.
- Updated dependencies
  - @jsonschema-editor/json-schema@0.1.18
  - @jsonschema-editor/json-schema-extensions@0.1.18
  - @jsonschema-editor/react@0.1.18

## 0.1.17

### Patch Changes

- 0498a62: Add schema editor `readonly` mode, boolean `x-switch` custom field, and polished checkbox/switch atoms. Also fix Vue categorization tab styles so they match React.
- Updated dependencies [0498a62]
  - @jsonschema-editor/json-schema@0.1.17
  - @jsonschema-editor/json-schema-extensions@0.1.17
  - @jsonschema-editor/react@0.1.17

## 0.1.16

### Patch Changes

- 875c3bf: Fix Leaflet `_leaflet_pos` crash when the React geometry map remounts under Strict Mode.
  - @jsonschema-editor/json-schema@0.1.16
  - @jsonschema-editor/json-schema-extensions@0.1.16
  - @jsonschema-editor/react@0.1.16

## 0.1.15

### Patch Changes

- Point package homepage and READMEs at the live demo site.
- Updated dependencies
  - @jsonschema-editor/json-schema@0.1.15
  - @jsonschema-editor/json-schema-extensions@0.1.15
  - @jsonschema-editor/react@0.1.15

## 0.1.14

### Patch Changes

- Add PayPal funding metadata for npm and GitHub Sponsors button.
- Updated dependencies
  - @jsonschema-editor/json-schema@0.1.14
  - @jsonschema-editor/json-schema-extensions@0.1.14
  - @jsonschema-editor/react@0.1.14

## 0.1.13

### Patch Changes

- e6f719d: Add built-in locales (fr, it, pl, uk, ru, zh, ja), rating/progress-bar/date-today field extensions, computed sync helpers, and example-site UX (low-code hero, multilingual get-started, scrollable form-data panel).
- Updated dependencies [e6f719d]
  - @jsonschema-editor/json-schema@0.1.13
  - @jsonschema-editor/json-schema-extensions@0.1.13
  - @jsonschema-editor/react@0.1.13

## 0.1.12

### Patch Changes

- 9d3c43c: UI layout palette drag-and-drop, control scope suggestions, and Category/Step label editing in Vue and React editors.
- Updated dependencies [9d3c43c]
  - @jsonschema-editor/react@0.1.12
  - @jsonschema-editor/json-schema-extensions@0.1.12
  - @jsonschema-editor/json-schema@0.1.12
