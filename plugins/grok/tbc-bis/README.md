# TBC Bank Business Integration Services - Grok Build plugin

Skills, commands and agents for integrating ERP, accounting and backend systems with TBC Bank Business Integration Services (BIS): OAuth 2.0 client credentials, account movements, statements, balances, single/batch transfers, transfer status, errors and sandbox testing.

> Generated from `shared/` by `scripts/build.mjs`. Edit the shared sources, not this folder.

## Install

```bash
grok plugin marketplace add TBCBank/bis-agent-plugins
grok plugin install tbc-bis --trust
# or directly: grok plugin install TBCBank/bis-agent-plugins#plugins/grok/tbc-bis --trust
```

Skills appear in the slash menu, e.g. `/tbc-bis:tbc-bis-transfers`.

## Skills

- `tbc-bis-accounts`
- `tbc-bis-authentication`
- `tbc-bis-errors`
- `tbc-bis-integration`
- `tbc-bis-sandbox-testing`
- `tbc-bis-transfers`

## Commands

- `bis-review`
- `bis-sandbox-tests`
- `bis-scaffold-client`
- `bis-sync-movements`
- `bis-transfer-payload`

## Agents

- `bis-integration-engineer`
- `bis-integration-reviewer`

## Safety

Everything defaults to the sandbox `https://test-api.tbcbank.ge`. The agents never submit production transfers without your explicit confirmation, and never print or store credentials.

Source documentation: https://developers.tbcbank.ge/llms.txt ("Business Integration Services" section).
