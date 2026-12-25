# Renderer contract

Vue and React share the same match model.

## Registration

- Vue: `registerVueExtension()` or the `extensions` prop
- React: `registerReactExtension()` or the `extensions` prop

Each form field registration has:

| Field | Meaning |
| --- | --- |
| `id` | Stable unique id |
| `priority` | Higher wins. Default `15` for extensions, built-ins use lower values |
| `match(schema, context)` | Return true when the renderer applies |
| `component` | Vue component or React component |

`FormFieldMatchContext` includes `scope`, `propertyName`, `label`, and `fieldSchema`.

## Built-in matchers

- `matchCustomAttribute(name)`
- `matchStringFormat(format)`
- `matchPropertyName(name)`

## Compatibility

Changing matcher priority of built-in renderers, removing context fields, or renaming public matchers is a breaking change after 1.0. See [VERSIONING.md](../VERSIONING.md).
