# Publishing

Checklist for maintainers before the first release and for subsequent releases.

## One-time setup

1. Create the GitHub repository `eumicro/jsonschema-editor` and push this monorepo
2. Create the npm organization `@jsonschema-editor` (the scope is currently **available**)

   **Prerequisite — log in locally:**

   ```bash
   npm login --auth-type=web
   npm whoami
   ```

   **Organization (website only):**

   1. Open https://www.npmjs.com/org/create
   2. Name: `jsonschema-editor`
   3. Plan: **Unlimited public packages** (free)
   4. Click **Create**

   **Verify:**

   ```bash
   npm org ls jsonschema-editor
   ```

   The repo includes `.npmrc` with `access=public` for scoped packages.
3. Add the GitHub secret `NPM_TOKEN` in the **Dev** environment

   Repository → **Settings** → **Environments** → **Dev** → **Environment secrets** → `NPM_TOKEN`

   The publish workflow (`.github/workflows/publish.yml`) uses `environment: Dev`.
4. Optional: link npm [Trusted Publishing](https://docs.npmjs.com/trusted-publishers) with GitHub

## Release process

1. Commit changes and merge to `main`
2. Add a changeset: `pnpm changeset`
3. Update versions and changelog: `pnpm version-packages`
4. Commit with updated versions and CHANGELOG
5. Push the version commit to `main`
6. `.github/workflows/release.yml` creates the GitHub release `vX.Y.Z` when that tag does not exist yet
7. The same workflow starts `.github/workflows/publish.yml` when npm does not yet contain that version. A release created with `GITHUB_TOKEN` does not start a second workflow by itself.

## Manual publish (fallback)

```bash
pnpm install
pnpm run build
pnpm run test
pnpm publish -r --access public
```

## Packages

| Package | Directory |
| --- | --- |
| `@jsonschema-editor/json-schema` | `jsonschema-editor-json-schema` |
| `@jsonschema-editor/json-schema-extensions` | `jsonschema-editor-json-schema-extensions` |
| `@jsonschema-editor/ui-schema` | `jsonschema-editor-ui-schema` |
| `@jsonschema-editor/vue` | `jsonschema-editor-vue` |
| `@jsonschema-editor/vue-extensions` | `jsonschema-editor-vue-extensions` |
| `@jsonschema-editor/react` | `jsonschema-editor-react` |
| `@jsonschema-editor/react-extensions` | `jsonschema-editor-react-extensions` |

The example apps (`jsonschema-editor-examples`, `jsonschema-editor-examples-react`) are `private` and are not published.
