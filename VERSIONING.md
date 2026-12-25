# Versioning

The seven published packages share one version (Changesets `fixed` group):

- `@jsonschema-editor/json-schema`
- `@jsonschema-editor/json-schema-extensions`
- `@jsonschema-editor/ui-schema`
- `@jsonschema-editor/vue`
- `@jsonschema-editor/vue-extensions`
- `@jsonschema-editor/react`
- `@jsonschema-editor/react-extensions`

## 0.x

Until `1.0.0`, minor and patch releases may include behavior changes. Each published change still needs a changeset and a changelog entry.

## 1.0 and later

After `1.0.0`:

- **Patch**: bug fixes, docs, internal refactors with no public API change
- **Minor**: backward-compatible features
- **Major**: breaking changes to public exports, CSS token names, renderer match contracts, or JSON/UI Schema roundtrip

Renderer matchers (`priority`, `FormFieldMatchContext`) are part of the public contract. See [docs/RENDERERS.md](./docs/RENDERERS.md).

## Release checklist

1. `pnpm run build`
2. `pnpm run typecheck`
3. `pnpm run lint`
4. `pnpm run test`
5. `pnpm run test:e2e`
6. Changeset + `pnpm version-packages`
7. Push to `main`; `.github/workflows/release.yml` creates GitHub release `vX.Y.Z` and starts the publish workflow when npm does not yet contain that version
