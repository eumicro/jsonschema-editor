# Changesets

Add changes for the next release as a markdown file:

```bash
pnpm changeset
```

Update versions and generate the changelog:

```bash
pnpm version-packages
```

Publish locally (with `NPM_TOKEN`):

```bash
pnpm release
```

On push to `main`, `.github/workflows/release.yml` creates the GitHub release for a new package version. Publishing then runs automatically when that release is published.
