# Compatibility

This document is the public contract for `@jsonschema-editor/*` 0.1.x.

## Runtime

| Surface | Supported |
| --- | --- |
| Node.js (build / test) | `>=20` |
| Vue | `^3.5.0` (`@jsonschema-editor/vue`) |
| React | `^18.0.0 \|\| ^19.0.0` (`@jsonschema-editor/react`) |
| Browsers (E2E) | Chromium, Firefox, WebKit via Playwright |

## JSON Schema

The object model roundtrips the keywords listed as **modeled**. Form validation uses AJV (`strict: false`) plus `ajv-formats`, so additional keywords that survive JSON roundtrip are still validated even when the editor does not expose a dedicated control.

JSON Schema draft: documents may carry `$schema`. The model does not enforce a single draft URI.

### Modeled keywords

| Keyword | Model | Editor control |
| --- | --- | --- |
| `$schema`, `$id` | `SchemaDocument` | no dedicated control |
| `$ref`, `$defs`, `definitions` | `RefSchema`, `SchemaDocument` | defs tree |
| `title`, `description`, `default`, `examples`, `enum`, `const` | metadata | title / description |
| `type` | node kind | type switch |
| `properties`, `required`, `additionalProperties` | `ObjectSchema` | object tree |
| `minProperties`, `maxProperties` | `ObjectSchema` | yes |
| `patternProperties` | `ObjectSchema` (roundtrip) | no dedicated control |
| `items`, `prefixItems`, `minItems`, `maxItems`, `uniqueItems` | `ArraySchema` | min/max/uniqueItems |
| `minLength`, `maxLength`, `pattern`, `format` | `StringSchema` | yes |
| `minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum`, `multipleOf` | `NumericSchema` | yes |
| `allOf`, `anyOf`, `oneOf` | `CompositionSchema`; an object whose `allOf` only holds rules loads as `ObjectSchema` | composition |
| `if`, `then`, `else` | `RuleCollection` on `ObjectSchema`; raw fragments on other nodes (roundtrip-safe, boolean fragments allowed) | Rules tab. Forms show the effective field properties; AJV validates the full schema. |

### Conditional rules

A single rule is stored directly as `if`/`then`/`else`; several rules are stored as `allOf` entries. Unchanged rules are written back as loaded. Rules that the editor cannot decompose stay available as raw JSON rules and are still evaluated. Rules inside `oneOf`/`anyOf` branches are validated but not applied to the form display. `default` inside a branch is not written into the data.

### Not modeled as first-class fields

These keywords are preserved only when they survive as custom / unknown keys on the JSON object. They are **not** first-class model fields:

- `unevaluatedProperties`, `unevaluatedItems`
- `dependentRequired`, `dependentSchemas`, `dependencies`
- `propertyNames`
- `contains`, `minContains`, `maxContains`
- `contentEncoding`, `contentMediaType`, `contentSchema`
- `$anchor`, `$dynamicRef`, `$dynamicAnchor`, `$vocabulary`
- `not`

Unknown keys that are not registered on `JsonSchemaAttributeRegistry` are dropped on load. Register custom `x-*` attributes, or load with `documentFromJSONWithExtensions()`.

## UI Schema

Element kinds: `Control`, `VerticalLayout`, `HorizontalLayout`, `Group`, `Label`, `Categorization`, `Category`, `Stepper`, `Step`.

| Feature | Model | Vue / React runtime |
| --- | --- | --- |
| `scope`, `label`, `i18n`, `options` | yes | yes |
| `options.detail`, `options.elementLabelProp` | yes | yes |
| `rule` (`SHOW` / `HIDE` / `ENABLE` / `DISABLE`) | yes | yes |

Rule conditions use the same scope syntax as controls. The condition schema is evaluated against the instance value at `condition.scope` and supports `not`, `allOf`, `anyOf`, `oneOf`, `minItems` and `maxItems`.

## Vue / React parity

| Feature | Vue | React |
| --- | --- | --- |
| Fillable form + visual editor | yes | yes |
| Conditional rules workbench and runtime | yes | yes |
| Format, values-source, computed, file, geometry, rating, progress bar, switch | yes | yes |
| `x-relation-reference` / `x-relation-snapshot` | yes | yes |
| Extension stylesheet `./style.css` | yes | yes |
| Plugin `install(app)` | Vue only | React uses providers / explicit registration |

Framework-specific APIs (composables vs hooks, Vue `install`) stay different by design.

## Theming

Published stylesheets define `--jse-*` tokens on `.jse-form`, `.jse-editor`, and related roots. Host apps override tokens on a parent element. See [docs/THEMING.md](./docs/THEMING.md).

## Versioning

See [VERSIONING.md](./VERSIONING.md).
