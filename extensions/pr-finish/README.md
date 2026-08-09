# Herdr PR Finish

Finish the pull request for the active Herdr worktree from a warm-accented popup designed to complement Tokyo Night. The plugin can squash-merge an open PR, close it, or remove a worktree whose PR is already closed or merged. After a successful merge, it pulls the merged changes into the repository's main checkout and opens that root workspace. It refuses to continue when the worktree has uncommitted changes and verifies the resulting PR state before asking Herdr to remove the checkout.

## Requirements

- Herdr 0.8.0 or newer
- Node.js and Bash
- `gh`, authenticated with GitHub
- `jq`
- [`gum`](https://github.com/charmbracelet/gum)

## Install

```bash
herdr plugin install mouseless0x/herdr-mods/extensions/pr-finish --yes
```

Bind the action in `config.toml`:

```toml
[[keys.command]]
key = "prefix+m"
type = "plugin_action"
command = "mous.pr-finish.finish"
description = "merge or close pull request"
```

Reload the configuration:

```bash
herdr server reload-config
```

## Local development

```bash
herdr plugin link /path/to/herdr-mods/extensions/pr-finish
npm test
```
