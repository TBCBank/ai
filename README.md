# TBC Bank API skill for AI coding assistants

`tbc-api/SKILL.md` teaches AI coding assistants how to use TBC Bank APIs. It follows the open [Agent Skills](https://agentskills.io) standard, so it works in Claude Code, GitHub Copilot, OpenAI Codex, Gemini CLI and other tools.

Full guide: https://developers.tbcbank.ge/docs/ai

## Install

Run from the root of your project:

| Tool | Command |
|---|---|
| Claude Code | `mkdir -p .claude/skills/tbc-api && curl -o .claude/skills/tbc-api/SKILL.md https://raw.githubusercontent.com/TBCBank/ai/main/tbc-api/SKILL.md` |
| GitHub Copilot | `mkdir -p .github/skills/tbc-api && curl -o .github/skills/tbc-api/SKILL.md https://raw.githubusercontent.com/TBCBank/ai/main/tbc-api/SKILL.md` |
| Codex / Gemini CLI | `mkdir -p .agents/skills/tbc-api && curl -o .agents/skills/tbc-api/SKILL.md https://raw.githubusercontent.com/TBCBank/ai/main/tbc-api/SKILL.md` |
| Other tools | `curl https://raw.githubusercontent.com/TBCBank/ai/main/tbc-api/SKILL.md >> AGENTS.md` |

In Gemini CLI, Agent Skills are experimental: turn them on in settings, then run `/skills list`.

## Security

Never share API keys, client secrets, access tokens, private keys or customer data with AI tools your organization has not approved. Review AI-generated code against the documentation before deploying to production.

## Questions

Developer portal: https://developers.tbcbank.ge
