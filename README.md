# TBC Bank BIS - AI agent plugins

Plugins for **GitHub Copilot**, **Claude Code**, **Cursor** and **Grok Build** that teach AI coding agents how to integrate with **TBC Bank Business Integration Services (BIS)**. BIS is the REST API that connects ERP, accounting and backend systems to TBC Bank for account movements, statements, balances and transfer initiation.

The content comes from the *"Documentation: Business Integration Services"* section of <https://developers.tbcbank.ge/llms.txt> and the embedded OpenAPI definitions.

## What's inside

| Type | Name | Purpose |
| --- | --- | --- |
| Skill | `tbc-bis-integration` | Entry point: environments, endpoint map, permissions, data format, safety rules, client samples (curl / Python / TypeScript / C#) |
| Skill | `tbc-bis-authentication` | OAuth 2.0 client credentials, scopes, token caching, sandbox and production credentials |
| Skill | `tbc-bis-accounts` | Movements (paging), movement by ID, statements, balances, enums, SOAP-to-REST mapping |
| Skill | `tbc-bis-transfers` | Single (207 Multi-Status) and batch import, per-type required fields, validation, idempotency and recovery, status polling |
| Skill | `tbc-bis-errors` | `problem+json`, all error codes, retry policy |
| Skill | `tbc-bis-sandbox-testing` | Every documented sandbox scenario with expected results, plus negative tests |
| Command | `bis-scaffold-client` | Generate a BIS client in the project's language |
| Command | `bis-sync-movements` | Implement an idempotent transaction import |
| Command | `bis-transfer-payload` | Build and validate a transfer JSON payload without sending it |
| Command | `bis-sandbox-tests` | Generate sandbox integration tests |
| Command | `bis-review` | Review existing BIS integration code |
| Agent | `bis-integration-engineer` | Implements BIS integrations |
| Agent | `bis-integration-reviewer` | Read-only reviewer for money-safety, secrets and contract issues |
| Rule (Cursor) | `tbc-bis-guardrails` | Sandbox-first, no secrets, idempotent transfers |

The skills also cover places where the official guides and the OpenAPI definitions disagree (for example `transferId` vs `id`, or `singleTransferData` vs `transferData`), so generated code handles both forms.

## Install

### GitHub Copilot (CLI / VS Code)

```bash
copilot plugin marketplace add TBCBank/bis-agent-plugins
copilot plugin install tbc-bis@tbc-bank
```

### Claude Code

```text
/plugin marketplace add TBCBank/bis-agent-plugins
/plugin install tbc-bis@tbc-bank
```

### Cursor

Add the marketplace `TBCBank/bis-agent-plugins` under **Cursor Settings -> Plugins** and install **tbc-bis**. For local use, copy `plugins/cursor/tbc-bis` to `~/.cursor/plugins/local/tbc-bis`.

### Grok Build

```bash
grok plugin marketplace add TBCBank/bis-agent-plugins
grok plugin install tbc-bis --trust
```

### Skills only (any Agent Skills-compatible tool)

Copy the folders in `shared/skills/` into your tool's skills directory, for example `.github/skills/`, `.claude/skills/`, `.cursor/skills/` or `~/.grok/skills/`.

## Repository layout

```text
.claude-plugin/marketplace.json      Claude Code marketplace
.github/plugin/marketplace.json      GitHub Copilot marketplace
.cursor-plugin/marketplace.json      Cursor marketplace
.grok-plugin/marketplace.json        Grok Build marketplace
plugins/
  claude/tbc-bis/   .claude-plugin/plugin.json, skills/, commands/, agents/
  copilot/tbc-bis/  plugin.json, skills/, commands/, agents/*.agent.md
  cursor/tbc-bis/   .cursor-plugin/plugin.json, skills/, commands/, agents/, rules/
  grok/tbc-bis/     .grok-plugin/plugin.json, skills/, commands/, agents/
shared/             single source of truth: skills, commands, agents, rules
plugin.config.json  name, version, description, author, keywords
scripts/build.mjs   renders plugins/ and marketplaces from shared/ (Node 18+, no dependencies)
```

## Editing

1. Edit files in `shared/` or `plugin.config.json`. Don't edit `plugins/` directly.
2. Run `node scripts/build.mjs`.
3. Commit the changes. CI runs `node scripts/build.mjs --check` to make sure the generated files are up to date and valid.

When you change behavior, bump `version` in `plugin.config.json`.

## Safety

- Every example and test defaults to the sandbox `https://test-api.tbcbank.ge`.
- Agents are told never to submit production transfers (`api.tbcbank.ge/bab/v1/transfers`) without explicit confirmation of the exact payload.
- No credentials are included. Use environment variables such as `TBC_BIS_CLIENT_ID` and `TBC_BIS_CLIENT_SECRET`, or a secret store.

## License

MIT - see [LICENSE](LICENSE). The API behavior described here belongs to TBC Bank's public documentation at <https://developers.tbcbank.ge>.
