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

CI (`.github/workflows/validate.yml`) runs the same checks on every pull request.

## Content guidelines

- Base every statement on the public documentation at https://developers.tbcbank.ge. Add a `Source:` link to each reference file.
- If the docs contradict each other, write it down and tell the assistant to parse both forms. Don't pick one silently.
- Use placeholders only. **Never** copy sample keys, sandbox credentials, merchant keys, IBANs, or IDs from the docs, even public ones. Link to the docs page instead. See [SECURITY.md](SECURITY.md).
- Keep `SKILL.md` short and use it for routing. Put the details in `references/`. The `description` in the frontmatter must be 1024 characters or fewer.
- Bump the plugin `version` in `plugins.config.json` whenever its content changes.
- If a scanner hit is truly a false positive, add `tbc-scan:allow` to that line, and explain why in the pull request.
