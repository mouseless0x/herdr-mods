# Herdr Worktree Seed

A Herdr plugin that prepares every newly created worktree by:

1. Copying `.env` from the repository's primary checkout, without overwriting an existing file.
2. Detecting npm, pnpm, Yarn, or Bun and running `<manager> install` in the new worktree.

The package manager is selected from the `packageManager` field in `package.json` first, then from a lockfile. Node projects without either default to npm. Repositories without `package.json` skip dependency installation.

## Requirements

- Herdr 0.8.0 or newer
- Node.js
- The project's package manager available on `PATH`

## Install from GitHub

```bash
herdr plugin install mouseless0x/herdr-mods/extensions/worktree-seed
```

## Link locally

```bash
herdr plugin link /home/mous/Code/Me/herdr-mods/extensions/worktree-seed
herdr plugin list --plugin mous.worktree-seed
```

The event hook takes effect immediately after linking. Create a worktree normally:

```bash
herdr worktree create --cwd /path/to/repository --branch feat/example
```

Herdr runs event hooks asynchronously. Check execution results with:

```bash
herdr plugin log list --plugin mous.worktree-seed
```

## Development

Run the repository-level test suite from the repository root:

```bash
npm test
```

Unregister the local plugin with:

```bash
herdr plugin unlink mous.worktree-seed
```
