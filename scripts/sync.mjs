#!/usr/bin/env node
// Generates provider plugins and marketplace catalogs from canonical sources:
//   plugins.config.json, skills/, commands/, shared/
// Usage:
//   node scripts/sync.mjs          write generated files
//   node scripts/sync.mjs --check  exit 1 if generated files are missing or out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (...p) => path.join(ROOT, ...p);
const json = (obj) => JSON.stringify(obj, null, 2) + "\n";
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

export const PROVIDERS = ["claude", "cursor", "grok", "copilot", "codex"];
export const MARKETPLACE_FILES = {
  claude: ".claude-plugin/marketplace.json",
  cursor: ".cursor-plugin/marketplace.json",
  grok: ".grok-plugin/marketplace.json",
  copilot: ".github/plugin/marketplace.json",
  codex: ".agents/plugins/marketplace.json",
};
export const MANIFEST_PATH = {
  claude: ".claude-plugin/plugin.json",
  cursor: ".cursor-plugin/plugin.json",
  grok: ".grok-plugin/plugin.json",
  copilot: "plugin.json",
  codex: "plugin.json",
};
// Portable Agent Plugins 1.0 packages: skills only, no slash commands or hooks.
export const AGENT_PLUGINS_PROVIDERS = new Set(["copilot", "codex"]);
export const AGENT_PLUGINS_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const PROVIDER_TITLE = { claude: "Claude", cursor: "Cursor", grok: "Grok", copilot: "GitHub Copilot", codex: "OpenAI Codex" };

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

export function loadConfig() {
  return JSON.parse(read(rel("plugins.config.json")));
}

function baseManifest(cfg, p) {
  return {
    name: p.name,
    description: p.description,
    version: p.version,
    author: { name: cfg.owner.name, url: cfg.owner.url },
    homepage: cfg.homepage,
    repository: cfg.repository,
    license: cfg.license,
    keywords: p.keywords,
  };
}

function manifestFor(provider, cfg, p) {
  const base = baseManifest(cfg, p);
  switch (provider) {
    case "claude":
      return { name: p.name, displayName: p.displayName, ...base };
    case "cursor":
      return { ...base, author: { name: cfg.owner.name } };
    case "grok":
      return { ...base, keywords: [...p.keywords, "grok", "grok build"] };
    case "copilot":
    case "codex":
      return { $schema: AGENT_PLUGINS_SCHEMA, ...base };
    default:
      throw new Error(`Unknown provider ${provider}`);
  }
}

const CLAUDE_HOOKS = {
  description: "TBC secret guard: blocks hardcoded TBC Bank credentials in agent file writes and in user prompts.",
  hooks: {
    PreToolUse: [
      {
        matcher: "Write|Edit|MultiEdit|NotebookEdit",
        hooks: [{ type: "command", command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/scripts/secret-guard.mjs"], timeout: 10 }],
      },
    ],
    UserPromptSubmit: [
      {
        hooks: [{ type: "command", command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/scripts/secret-guard.mjs"], timeout: 10 }],
      },
    ],
  },
};

function pluginReadme(provider, cfg, p) {
  const repo = cfg.repository.replace(/^https:\/\/github\.com\//, "");
  const mp = cfg.marketplace.name;
  const install = {
    claude: [
      "```bash",
      `claude plugin marketplace add ${repo}`,
      `claude plugin install ${p.name}@${mp}`,
      "```",
      "",
      "Or inside Claude Code: `/plugin marketplace add " + repo + "` and then `/plugin install " + p.name + "@" + mp + "`.",
    ],
    cursor: [
      "Add this repository as a team marketplace in Cursor, or import the plugin folder directly:",
      "",
      "```text",
      `https://github.com/${repo}  →  providers/cursor/${p.name}`,
      "```",
    ],
    grok: [
      "Add this repository as a plugin marketplace in Grok Build, then install:",
      "",
      "```text",
      `${p.name}@${mp}`,
      "```",
    ],
    copilot: [
      "GitHub Copilot CLI:",
      "",
      "```bash",
      `copilot plugin marketplace add ${repo}`,
      `copilot plugin install ${p.name}@${mp}`,
      "```",
      "",
      "VS Code: add `" + repo + "` to the `chat.plugins.marketplaces` setting and install **" + p.displayName + "** from the Extensions view (`@agentPlugins`).",
    ],
    codex: [
      "Codex CLI:",
      "",
      "```bash",
      `codex plugin marketplace add ${repo}`,
      `codex plugin add ${p.name}@${mp}`,
      "```",
      "",
      "Or run `codex`, then `/plugins`, and pick the plugin from the **" + cfg.marketplace.displayName + "** marketplace.",
    ],
  }[provider];

  const components = [
    `- **Skills:** ${p.skills.map((s) => "`" + s + "`").join(", ")}`,
    !AGENT_PLUGINS_PROVIDERS.has(provider) ? `- **Commands:** ${p.commands.map((c) => "`/" + c + "`").join(", ")}` : null,
    provider === "claude" ? "- **Hooks:** TBC secret guard (blocks hardcoded credentials in file writes and prompts; requires Node.js 18+)" : null,
    provider === "cursor" ? "- **Rules:** `tbc-data-safety`" : null,
  ].filter(Boolean);

  return [
    `# ${p.displayName} – ${PROVIDER_TITLE[provider]} plugin`,
    "",
    "> Generated by `scripts/sync.mjs` – do not edit. Change `skills/`, `commands/`, `shared/` or `plugins.config.json` instead.",
    "",
    p.description,
    "",
    "## Contents",
    "",
    ...components,
    "",
    "## Install",
    "",
    ...install,
    "",
    "## Security",
    "",
    "This plugin contains documentation guidance only – no credentials, no customer data and no network calls.",
    "Never paste API keys, client secrets, tokens, merchant keys or customer banking data into an AI assistant.",
    "",
    `Documentation: ${cfg.homepage}`,
    "",
  ].join("\n");
}

/** Builds the full map of generated files: { relativePath: content }. */
export function generate() {
  const cfg = loadConfig();
  const files = new Map();
  const put = (p, content) => files.set(p.split(path.sep).join("/"), content);

  for (const provider of PROVIDERS) {
    for (const p of cfg.plugins) {
      const base = `providers/${provider}/${p.name}`;
      put(`${base}/${MANIFEST_PATH[provider]}`, json(manifestFor(provider, cfg, p)));
      put(`${base}/README.md`, pluginReadme(provider, cfg, p));

      for (const skill of p.skills) {
        const src = rel("skills", skill);
        if (!fs.existsSync(path.join(src, "SKILL.md"))) throw new Error(`Missing skills/${skill}/SKILL.md`);
        for (const f of walk(src)) put(`${base}/skills/${skill}/${path.relative(src, f)}`, read(f));
      }

      if (!AGENT_PLUGINS_PROVIDERS.has(provider)) {
        for (const c of p.commands) {
          const src = rel("commands", p.name, `${c}.md`);
          if (!fs.existsSync(src)) throw new Error(`Missing commands/${p.name}/${c}.md`);
          put(`${base}/commands/${c}.md`, read(src));
        }
      }
      if (provider === "claude") {
        put(`${base}/hooks/hooks.json`, json(CLAUDE_HOOKS));
        put(`${base}/scripts/secret-guard.mjs`, read(rel("shared/scripts/secret-guard.mjs")));
        put(`${base}/scripts/sensitive-patterns.mjs`, read(rel("shared/scripts/sensitive-patterns.mjs")));
      }
      if (provider === "cursor") {
        for (const f of walk(rel("shared/rules"))) put(`${base}/rules/${path.basename(f)}`, read(f));
      }
    }
  }

  const owner = { name: cfg.owner.name, url: cfg.owner.url };
  const entry = (provider, p) => ({
    name: p.name,
    source: `./providers/${provider}/${p.name}`,
    description: p.description,
    version: p.version,
    author: { name: cfg.owner.name },
  });

  put(MARKETPLACE_FILES.claude, json({
    name: cfg.marketplace.name,
    owner,
    metadata: { description: cfg.marketplace.description, version: cfg.marketplace.version },
    plugins: cfg.plugins.map((p) => ({
      ...entry("claude", p),
      homepage: cfg.homepage,
      repository: cfg.repository,
      license: cfg.license,
      keywords: p.keywords,
      category: "finance",
    })),
  }));
  put(MARKETPLACE_FILES.cursor, json({ name: cfg.marketplace.name, owner, plugins: cfg.plugins.map((p) => entry("cursor", p)) }));
  put(MARKETPLACE_FILES.grok, json({ name: cfg.marketplace.name, owner, plugins: cfg.plugins.map((p) => entry("grok", p)) }));
  put(MARKETPLACE_FILES.copilot, json({
    name: cfg.marketplace.name,
    metadata: { description: cfg.marketplace.description, version: cfg.marketplace.version },
    owner,
    plugins: cfg.plugins.map((p) => ({
      name: p.name,
      source: `providers/copilot/${p.name}`,
      description: p.description,
      version: p.version,
    })),
  }));
  put(MARKETPLACE_FILES.codex, json({
    name: cfg.marketplace.name,
    owner,
    interface: { displayName: cfg.marketplace.displayName },
    plugins: cfg.plugins.map((p) => ({
      name: p.name,
      // Resolved relative to the repository (marketplace) root.
      source: { source: "local", path: `./providers/codex/${p.name}` },
      policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
      category: "Finance",
    })),
  }));

  return files;
}

/** Returns a list of drift problems between generated output and the working tree. */
export function checkDrift(files = generate()) {
  const problems = [];
  for (const [p, content] of files) {
    const full = rel(p);
    if (!fs.existsSync(full)) problems.push(`missing: ${p}`);
    else if (read(full) !== content) problems.push(`out of date: ${p}`);
  }
  if (fs.existsSync(rel("providers"))) {
    for (const f of walk(rel("providers"))) {
      const p = path.relative(ROOT, f).split(path.sep).join("/");
      if (p === "providers/README.md") continue;
      if (!files.has(p)) problems.push(`unexpected (not generated): ${p}`);
    }
  }
  return problems;
}

function write(files) {
  for (const provider of PROVIDERS) fs.rmSync(rel("providers", provider), { recursive: true, force: true });
  for (const [p, content] of files) {
    const full = rel(p);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = generate();
  if (process.argv.includes("--check")) {
    const problems = checkDrift(files);
    if (problems.length) {
      console.error(`Generated files are out of sync (${problems.length}). Run: node scripts/sync.mjs`);
      for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
      process.exit(1);
    }
    console.log(`sync check passed (${files.size} generated files up to date)`);
  } else {
    write(files);
    console.log(`generated ${files.size} files`);
  }
}
