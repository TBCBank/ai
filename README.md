# TBC Bank – AI plugins and skills

Official TBC Bank plugins and [Agent Skills](https://agentskills.io) that teach AI coding assistants how to integrate correctly and securely with [TBC Bank APIs](https://developers.tbcbank.ge).

| Plugin | What it covers |
| --- | --- |
| **`tbc-business-integration-services`** | Business Integration Services (BIS): OAuth client credentials, account movements, statements, balances, single and batch transfers, transfer status, errors, sandbox scenarios, SOAP → REST migration |
| **`tbc-online-installment`** | Online Installment (TBC განვადება): create redirect and QR applications, statuses 0–13, confirm or cancel, status-change sync, testing, go-live |
| **`tbc-exchange-rates`** | Exchange Rates: TBC commercial and official NBG rates for GEL, historical rates, conversion, caching |

Each plugin is built for **Claude Code**, **Cursor**, **Grok Build**, **GitHub Copilot** (CLI and VS Code), and **OpenAI Codex**.

## Install

Marketplace name: **`tbc-bank`**.

### Claude Code

```bash
claude plugin marketplace add TBCBank/ai
claude plugin install tbc-business-integration-services@tbc-bank
claude plugin install tbc-online-installment@tbc-bank
claude plugin install tbc-exchange-rates@tbc-bank
```

The Claude plugins include a **secret guard hook** (requires Node.js 18+). It stops the agent from writing hardcoded TBC credentials into your files, and stops prompts that contain them from being sent. To turn it off temporarily, set `TBC_SECRET_GUARD=off`.

### GitHub Copilot

```bash
copilot plugin marketplace add TBCBank/ai
copilot plugin install tbc-exchange-rates@tbc-bank
```

In VS Code, add `TBCBank/ai` to the `chat.plugins.marketplaces` setting, then install the plugins from the Extensions view (`@agentPlugins`).

### OpenAI Codex

```bash
codex plugin marketplace add TBCBank/ai
codex plugin add tbc-exchange-rates@tbc-bank
```

Or run `codex`, then `/plugins`, and browse the **TBC Bank developer plugins** marketplace. Codex plugins contain the skills only (no slash commands or hooks). The catalog is in [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json).

### Cursor and Grok Build

Add `https://github.com/TBCBank/ai` as a plugin marketplace. The catalogs are in [`.cursor-plugin/marketplace.json`](.cursor-plugin/marketplace.json) and [`.grok-plugin/marketplace.json`](.grok-plugin/marketplace.json).

### Skills only (any tool)

Copy one skill folder into your project's skills directory:

```bash
git clone --depth 1 https://github.com/TBCBank/ai.git /tmp/tbc-ai
cp -r /tmp/tbc-ai/skills/tbc-exchange-rates .claude/skills/   # Claude Code
cp -r /tmp/tbc-ai/skills/tbc-exchange-rates .github/skills/   # GitHub Copilot
cp -r /tmp/tbc-ai/skills/tbc-exchange-rates .agents/skills/   # Codex / Gemini CLI / others
```

The general single-file skill [`tbc-api/SKILL.md`](tbc-api/SKILL.md) is still available at its original URL.

## Repository layout

```text
.claude-plugin/marketplace.json   Claude Code marketplace        (generated)
.cursor-plugin/marketplace.json   Cursor marketplace             (generated)
.grok-plugin/marketplace.json     Grok Build marketplace         (generated)
.github/plugin/marketplace.json   GitHub Copilot marketplace     (generated)
.agents/plugins/marketplace.json  OpenAI Codex marketplace       (generated)
.github/workflows/validate.yml    CI: sync check, validation, Waza and SkillSpector
plugins.config.json               Plugin metadata – single source of truth
skills/                           Canonical Agent Skills (SKILL.md + references/)
commands/                         Canonical slash commands, per plugin
shared/rules/                     Cursor rules
shared/scripts/                   Secret guard hook + sensitive-content patterns
evals/<skill>/                    Waza agent evals (eval.yaml, tasks/, fixtures/); run locally
providers/<tool>/<plugin>/        Generated, ready-to-install plugins (do not edit)
scripts/sync.mjs                  Generates providers/ and the marketplaces
scripts/validate.mjs              Manifest, link, drift and sensitive-content validation
.waza.yaml                        Waza token limits (SKILL.md 500, other Markdown 2000)
.skillspector-baseline.yaml       Accepted SkillSpector false positives, each with a reason
tbc-api/SKILL.md                  Original single-file skill
```

## Security model

These plugins are **documentation only**. They contain no credentials, no customer data, no MCP servers, and make no network calls.

- Skills tell the assistant to keep TBC calls **on the server**, to read secrets from environment variables or a vault, to use placeholders (`<CLIENT_SECRET>`) in every example, and never to log tokens or banking data.
- Sample keys, sandbox credentials, merchant keys, account numbers, and session IDs from the public docs were **deliberately left out**. Skills link to the docs pages so developers can copy the current values into their own local test configuration.
- `scripts/validate.mjs` runs in CI and **fails the build** if any credential-like value, IBAN, UUID, 9+ digit identifier, e-mail address, private IP, internal host name, or non-allow-listed URL shows up in the repository.
- Pull requests also run the pinned Microsoft Waza static readiness and token-budget checks and a pinned NVIDIA SkillSpector static security scan (prompt injection, data exfiltration, supply chain, and more) for the canonical skills. SkillSpector fails the build on any finding that isn't an accepted, documented false positive in `.skillspector-baseline.yaml`. Neither check sends skill content to a model.

Never paste real API keys, client secrets, tokens, merchant keys, or customer data into an AI assistant. Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Development

```bash
node scripts/sync.mjs        # regenerate providers/ and the marketplaces after editing skills/, commands/, shared/ or plugins.config.json
node scripts/validate.mjs    # must pass before every commit (also runs in CI)
waza tokens check --strict skills/<skill>   # token budget (also runs in CI)
waza run evals/<skill>/eval.yaml            # live agent evals; local only, calls a model
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclaimer

AI-generated code can be wrong. Check it against the official documentation at https://developers.tbcbank.ge and test it in the TBC test environment before you use it in production.

## License

[MIT](LICENSE)
