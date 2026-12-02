#!/usr/bin/env node
// Renders the Claude Code, GitHub Copilot, Cursor and Grok Build plugins and their
// marketplace manifests from shared/ and plugin.config.json.
//
//   node scripts/build.mjs           regenerate plugins/ and marketplace files
//   node scripts/build.mjs --check   fail if generated files are missing or stale (CI)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const SHARED = path.join(ROOT, "shared");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "plugin.config.json"), "utf8"));

const PLATFORMS = ["claude", "copilot", "cursor", "grok"];
const pluginDir = (p) => `plugins/${p}/${cfg.name}`;
const errors = [];
const out = new Map();

const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const json = (o) => JSON.stringify(o, null, 2) + "\n";
const emit = (rel, content) => out.set(rel.split(path.sep).join("/"), content);

function parseFrontmatter(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) {
    errors.push(`${file}: missing YAML frontmatter`);
    return { data: {}, body: text };
  }
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('"')) v = JSON.parse(v);
    else if (v.startsWith("'")) v = v.slice(1, -1).replace(/''/g, "'");
    else if (v === "true" || v === "false") v = v === "true";
    data[kv[1]] = v;
  }
  return { data, body: m[2] };
}

function frontmatter(obj) {
  const lines = Object.entries(obj)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${typeof v === "boolean" ? v : JSON.stringify(v)}`);
  return `---\n${lines.join("\n")}\n---\n`;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

// ---------- validate + load shared content ----------
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const skills = fs.readdirSync(path.join(SHARED, "skills")).sort().map((dir) => {
  const root = path.join(SHARED, "skills", dir);
  const skillFile = path.join(root, "SKILL.md");
  const { data, body } = parseFrontmatter(read(skillFile), skillFile);
  if (data.name !== dir) errors.push(`${skillFile}: name "${data.name}" must equal folder "${dir}"`);
  if (!NAME_RE.test(dir) || dir.length > 64) errors.push(`${skillFile}: invalid skill name "${dir}"`);
  if (!data.description || data.description.length > 1024)
    errors.push(`${skillFile}: description must be 1-1024 chars (has ${data.description?.length ?? 0})`);
  if (body.split("\n").length > 500) errors.push(`${skillFile}: keep SKILL.md under 500 lines`);
  const files = walk(root);
  for (const f of files.filter((f) => f.endsWith(".md"))) {
    for (const [, link] of read(f).matchAll(/\]\(((?!https?:|#|mailto:)[^)\s]+)\)/g)) {
      if (!fs.existsSync(path.resolve(path.dirname(f), link))) errors.push(`${f}: broken link ${link}`);
    }
  }
  return { dir, root, files };
});

const loadDocs = (sub) =>
  fs.readdirSync(path.join(SHARED, sub)).filter((f) => f.endsWith(".md")).sort().map((f) => {
    const file = path.join(SHARED, sub, f);
    const { data, body } = parseFrontmatter(read(file), file);
    const name = path.basename(f, ".md");
    if (data.name !== name) errors.push(`${file}: name must equal file name "${name}"`);
    if (!data.description || data.description.length > 1024) errors.push(`${file}: invalid description`);
    return { name, data, body };
  });

const commands = loadDocs("commands");
const agents = loadDocs("agents");
const rules = fs.readdirSync(path.join(SHARED, "rules")).filter((f) => f.endsWith(".mdc")).sort();

if (!NAME_RE.test(cfg.name)) errors.push(`plugin.config.json: invalid plugin name "${cfg.name}"`);
if (!NAME_RE.test(cfg.marketplace.name)) errors.push(`plugin.config.json: invalid marketplace name`);

// ---------- per-platform rendering ----------
const ARGS = {
  claude: "$ARGUMENTS",
  grok: "$ARGUMENTS",
  cursor: "(any text the user typed after the command)",
  copilot: "(any text the user typed after the command)",
};

const baseManifest = {
  name: cfg.name,
  version: cfg.version,
  description: cfg.description,
  author: cfg.author,
  homepage: cfg.homepage,
  repository: cfg.repository,
  license: cfg.license,
  keywords: cfg.keywords,
};

const manifests = {
  claude: [".claude-plugin/plugin.json", baseManifest],
  grok: [".grok-plugin/plugin.json", baseManifest],
  cursor: [
    ".cursor-plugin/plugin.json",
    {
      ...baseManifest,
      displayName: cfg.displayName,
      category: cfg.category,
      tags: cfg.keywords.slice(0, 6),
      skills: "./skills/",
      rules: "./rules/",
      agents: "./agents/",
      commands: "./commands/",
    },
  ],
  copilot: [
    "plugin.json",
    { ...baseManifest, category: cfg.category, skills: "skills/", agents: "agents/", commands: "commands/" },
  ],
};

function renderCommand(platform, c) {
  const body = c.body.replaceAll("{{ARGS}}", ARGS[platform]);
  const fm =
    platform === "claude" || platform === "grok"
      ? { description: c.data.description, "argument-hint": c.data["argument-hint"] }
      : { name: c.name, description: c.data.description };
  return frontmatter(fm) + body;
}

function renderAgent(platform, a) {
  const ro = a.data.readonly === true;
  const fm = {
    claude: { name: a.name, description: a.data.description, tools: ro ? "Read, Grep, Glob" : undefined, model: "inherit" },
    grok: { name: a.name, description: a.data.description },
    cursor: { name: a.name, description: a.data.description, model: "inherit", readonly: ro },
    copilot: { name: a.name, description: a.data.description, tools: ro ? ["read", "search"] : undefined },
  }[platform];
  const file = platform === "copilot" ? `${a.name}.agent.md` : `${a.name}.md`;
  return [file, frontmatter(fm) + a.body];
}

const INSTALL = {
  claude: [
    "Claude Code",
    "```text\n/plugin marketplace add TBCBank/bis-agent-plugins\n/plugin install tbc-bis@tbc-bank\n```",
    "Commands are available as `/tbc-bis:bis-scaffold-client`, `/tbc-bis:bis-sync-movements`, etc.",
  ],
  copilot: [
    "GitHub Copilot (CLI and VS Code agent plugins)",
    "```bash\ncopilot plugin marketplace add TBCBank/bis-agent-plugins\ncopilot plugin install tbc-bis@tbc-bank\n# or directly: copilot plugin install TBCBank/bis-agent-plugins:plugins/copilot/tbc-bis\n```",
    "Custom agents appear in `/agent`; skills load automatically when relevant.",
  ],
  cursor: [
    "Cursor",
    "Add the marketplace `TBCBank/bis-agent-plugins` in **Cursor Settings -> Plugins** and install **tbc-bis**,\nor copy this folder to `~/.cursor/plugins/local/tbc-bis/` and reload Cursor.",
    "Includes the `tbc-bis-guardrails` rule in addition to skills, commands and agents.",
  ],
  grok: [
    "Grok Build",
    "```bash\ngrok plugin marketplace add TBCBank/bis-agent-plugins\ngrok plugin install tbc-bis --trust\n# or directly: grok plugin install TBCBank/bis-agent-plugins#plugins/grok/tbc-bis --trust\n```",
    "Skills appear in the slash menu, e.g. `/tbc-bis:tbc-bis-transfers`.",
  ],
};

function renderReadme(platform) {
  const [title, install, note] = INSTALL[platform];
  const list = (items) => items.map((i) => `- \`${i}\``).join("\n");
  return `# ${cfg.displayName} - ${title} plugin

${cfg.description}

> Generated from \`shared/\` by \`scripts/build.mjs\`. Edit the shared sources, not this folder.

## Install

${install}

${note}

## Skills

${list(skills.map((s) => s.dir))}

## Commands

${list(commands.map((c) => c.name))}

## Agents

${list(agents.map((a) => a.name))}

## Safety

Everything defaults to the sandbox \`https://test-api.tbcbank.ge\`. The agents never submit production transfers without your explicit confirmation, and never print or store credentials.

Source documentation: https://developers.tbcbank.ge/llms.txt ("Business Integration Services" section).
`;
}

for (const p of PLATFORMS) {
  const base = pluginDir(p);
  const [manifestPath, manifest] = manifests[p];
  emit(`${base}/${manifestPath}`, json(manifest));
  emit(`${base}/README.md`, renderReadme(p));
  for (const s of skills) {
    for (const f of s.files) emit(`${base}/skills/${s.dir}/${path.relative(s.root, f)}`, read(f));
  }
  for (const c of commands) emit(`${base}/commands/${c.name}.md`, renderCommand(p, c));
  for (const a of agents) {
    const [file, content] = renderAgent(p, a);
    emit(`${base}/agents/${file}`, content);
  }
  if (p === "cursor") for (const r of rules) emit(`${base}/rules/${r}`, read(path.join(SHARED, "rules", r)));
}

// ---------- marketplaces ----------
const owner = cfg.marketplace.owner;
const entry = (source) => ({
  name: cfg.name,
  source,
  description: cfg.description,
  version: cfg.version,
  author: cfg.author,
  homepage: cfg.homepage,
  repository: cfg.repository,
  license: cfg.license,
  keywords: cfg.keywords,
  category: cfg.category,
});

emit(".claude-plugin/marketplace.json", json({
  $schema: "https://anthropic.com/claude-code/marketplace.schema.json",
  name: cfg.marketplace.name,
  description: cfg.marketplace.description,
  owner,
  metadata: { description: cfg.marketplace.description, version: cfg.version },
  plugins: [entry(`./${pluginDir("claude")}`)],
}));

emit(".github/plugin/marketplace.json", json({
  name: cfg.marketplace.name,
  owner,
  metadata: { description: cfg.marketplace.description, version: cfg.version },
  plugins: [entry(`./${pluginDir("copilot")}`)],
}));

emit(".cursor-plugin/marketplace.json", json({
  name: cfg.marketplace.name,
  owner,
  metadata: { description: cfg.marketplace.description },
  plugins: [{ name: cfg.name, source: pluginDir("cursor"), description: cfg.description, keywords: cfg.keywords, category: cfg.category }],
}));

emit(".grok-plugin/marketplace.json", json({
  name: cfg.marketplace.name,
  description: cfg.marketplace.description,
  owner,
  plugins: [{
    name: cfg.name,
    description: cfg.description,
    category: cfg.category,
    source: { type: "local", path: `./${pluginDir("grok")}` },
    homepage: cfg.homepage,
    keywords: cfg.keywords,
    domains: cfg.domains,
    version: cfg.version,
    author: cfg.author,
  }],
}));

// ---------- write or check ----------
if (errors.length) {
  console.error("Validation failed:\n- " + errors.join("\n- "));
  process.exit(1);
}

if (CHECK) {
  const stale = [];
  for (const [rel, content] of out) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs) || read(abs) !== content) stale.push(rel);
  }
  const pluginsRoot = path.join(ROOT, "plugins");
  if (fs.existsSync(pluginsRoot)) {
    for (const f of walk(pluginsRoot)) {
      const rel = path.relative(ROOT, f).split(path.sep).join("/");
      if (!out.has(rel)) stale.push(`${rel} (unexpected)`);
    }
  }
  if (stale.length) {
    console.error("Generated files are stale. Run `node scripts/build.mjs`:\n- " + stale.join("\n- "));
    process.exit(1);
  }
  console.log(`OK: ${out.size} generated files are up to date.`);
} else {
  fs.rmSync(path.join(ROOT, "plugins"), { recursive: true, force: true });
  for (const [rel, content] of out) {
    const abs = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  console.log(`Generated ${out.size} files for ${PLATFORMS.join(", ")}.`);
}
