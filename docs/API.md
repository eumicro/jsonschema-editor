# Public API surface

Vue and React expose the same product capabilities with framework-native entry points.

## Shared

- `JsonSchemaForm` — fillable form
- `JsonSchemaFormEditor` — visual editor
- `ControlField`, `UiElementRenderer`
- `JseInput`, `JseSelect`, `JseCheckbox`, `JseSwitch`, `JseSchemaFormField`
- Type and attribute registries
- `registerDefaultControls`
- Validation helpers (`validateFormData`, `createFormValidator`)
- i18n (`locale`, `messages`, built-in locales)

## Vue only

- `install(app)` plugin
- Composables (`useFormDataSync`, `useJseI18n`, …)
- `RendererRegistry` legacy facade
- `createVueI18nAdapter`

## React only

- `JseI18nProvider`
- Hooks (`useArrayFieldValue`, `useFormData`, …)
- Context providers instead of Vue `install`

These differences are framework conventions, not missing product features.
