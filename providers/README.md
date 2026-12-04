# Provider plugins

This directory holds ready-to-install plugins for each AI coding tool:

| Tool | Folder | Manifest | Marketplace |
| --- | --- | --- | --- |
| Claude Code | `claude/<plugin>/` | `.claude-plugin/plugin.json` | `/.claude-plugin/marketplace.json` |
| Cursor | `cursor/<plugin>/` | `.cursor-plugin/plugin.json` | `/.cursor-plugin/marketplace.json` |
| Grok Build | `grok/<plugin>/` | `.grok-plugin/plugin.json` | `/.grok-plugin/marketplace.json` |
| GitHub Copilot (CLI, VS Code) | `copilot/<plugin>/` | `plugin.json` (Agent Plugins 1.0) | `/.github/plugin/marketplace.json` |
| OpenAI Codex | `codex/<plugin>/` | `plugin.json` (Agent Plugins 1.0) | `/.agents/plugins/marketplace.json` |

Copilot and Codex plugins are portable Agent Plugins packages: skills only, without slash commands or hooks.

Each provider has one folder per plugin, so each plugin's manifest, skills, and assets stay separate.

## Do not edit these files by hand

Everything here except this README is **generated** by `scripts/sync.mjs` from `skills/`, `commands/`, `shared/`, and `plugins.config.json`. Hand edits get overwritten, and CI fails when the generated files drift (`node scripts/sync.mjs --check`).
