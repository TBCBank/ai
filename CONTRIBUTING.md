# Contributing

## Where to edit

| To change | Edit | Don't edit |
| --- | --- | --- |
| Skill content | `skills/<skill>/SKILL.md`, `skills/<skill>/references/*.md` | `providers/**/skills/**` |
| Slash commands | `commands/<plugin>/<command>.md` | `providers/**/commands/**` |
| Cursor rules | `shared/rules/*.mdc` | `providers/cursor/**/rules/**` |
| Secret guard hook | `shared/scripts/*.mjs` | `providers/claude/**/scripts/**` |
| Plugin metadata, versions, new plugins | `plugins.config.json` | `providers/**/plugin.json`, `*/marketplace.json` |

Everything under `providers/` and every `marketplace.json` is **generated**.

## Workflow

```bash
node scripts/sync.mjs       # regenerate
node scripts/validate.mjs   # must pass
```

CI (`.github/workflows/validate.yml`) runs the same checks on every pull request, plus:

- **Microsoft Waza** static readiness report (`waza check`) for each canonical skill. Keep every `SKILL.md` under Waza's 500-token budget with `USE FOR:`, `DO NOT USE FOR:`, examples, and troubleshooting sections. Waza's `check` exits successfully even on low scores, so CI gates on `waza tokens check --strict` (every Markdown file within its token limit) and on `"ready": true` in `waza check --format json`. Run both locally before pushing.
- **NVIDIA SkillSpector** static security scan (`--no-llm`, pinned commit) of each skill. It fails the build on any active finding or incomplete analysis. Accepted false positives go in [`.skillspector-baseline.yaml`](.skillspector-baseline.yaml) as narrow rules with a `reason`; don't regenerate it to accept everything.

Live agent evals in `evals/<skill>/` are **not** run in CI because they call a model. Run them locally before changing skill behavior:

```bash
waza run evals/<skill>/eval.yaml --transcript-dir <temp-dir>
```

Graders should check behavior with case-insensitive regexes that accept every valid way of writing it, not exact wording.

## Content guidelines

- Base every statement on the public documentation at https://developers.tbcbank.ge. Add a `Source:` link to each reference file.
- If the docs contradict each other, write it down and tell the assistant to parse both forms. Don't pick one silently.
- Use placeholders only. **Never** copy sample keys, sandbox credentials, merchant keys, IBANs, or IDs from the docs, even public ones. Link to the docs page instead. See [SECURITY.md](SECURITY.md).
- Keep `SKILL.md` short and use it for routing. Put the details in `references/`. The `description` in the frontmatter must be 1024 characters or fewer.
- Don't add code examples in a programming language. Describe the API contract with `http`/`json` blocks, and API-specific pitfalls as language-neutral "Implementation notes" bullets. Each skill may have one short curl check against the test environment. It must read secrets from git-ignored files (`--config`, `-H @file`, `--data @file`), never from command-line arguments, and put the URL right after `curl` so the SkillSpector baseline rule for TBC's test API applies.
- Bump the plugin `version` in `plugins.config.json` whenever its content changes.
- If a scanner hit is truly a false positive, add `tbc-scan:allow` to that line, and explain why in the pull request.
