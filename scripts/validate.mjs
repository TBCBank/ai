#!/usr/bin/env node
// Validates the repository before publishing:
//   1. generated provider files are in sync (scripts/sync.mjs --check)
//   2. every JSON file parses; marketplace sources resolve to valid plugin manifests
//   3. SKILL.md / command frontmatter is valid; relative Markdown links resolve
//   4. strict sensitive-content scan (credentials, IBANs, UUIDs, e-mails, internal hosts, non-allow-listed URLs)
//   5. scanner self-test (detects synthetic secrets, ignores placeholders)
// Usage:
//   node scripts/validate.mjs                 validate this repository
//   node scripts/validate.mjs --scan <dir>    run only the strict sensitive scan on another directory
import fs from "node:fs";
import path from "node:path";
import { ROOT, PROVIDERS, MARKETPLACE_FILES, MANIFEST_PATH, AGENT_PLUGINS_PROVIDERS, AGENT_PLUGINS_SCHEMA, checkDrift, loadConfig } from "./sync.mjs";
import { scanText } from "../shared/scripts/sensitive-patterns.mjs";

const TEXT_EXT = new Set([".md", ".mdc", ".json", ".mjs", ".js", ".ts", ".yml", ".yaml", ".txt", ".toml", ""]);
const SKIP_DIRS = new Set([".git", "node_modules"]);
const SCANNER_FILE = "sensitive-patterns.mjs";
const NAME_RE = /^[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?$/;

const errors = [];
const err = (msg) => errors.push(msg);
const posix = (p) => p.split(path.sep).join("/");

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function frontmatter(text) {
  const m = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fields = {};
  const lines = m[1].split("\n");
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let [, key, value] = kv;
    if (/^[>|][-+]?$/.test(value)) {
      const block = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === "")) block.push(lines[++i].trim());
      value = block.join(value.startsWith(">") ? " " : "\n").trim();
    }
    fields[key] = value.replace(/^["']|["']$/g, "");
  }
  return fields;
}

function scanFiles(files, base) {
  let count = 0;
  for (const f of files) {
    if (path.basename(f) === SCANNER_FILE) continue;
    if (!TEXT_EXT.has(path.extname(f).toLowerCase())) continue;
    const findings = scanText(fs.readFileSync(f, "utf8"), { strict: true });
    for (const x of findings) {
      err(`sensitive [${x.rule}] ${posix(path.relative(base, f))}:${x.line} – ${x.description} (${x.excerpt})`);
      count++;
    }
  }
  return count;
}

function selfTest() {
  // Synthetic values assembled at runtime so no secret-looking literal is stored in the repo.
  const k = "Zq7" + "Lm2Xv9" + "Rt4Wp8Ny";
  const mustDetect = [
    `headers: { apikey: "${k}${k}" }`,
    `client_secret = "s3cr3t${k}"`,
    `Authorization: Basic ${Buffer.from("id-" + k + ":secret-" + k).toString("base64")}`,
    `Authorization: Bearer ${k}${k}.${k}`,
    `"merchant` + `Key": "Merchant${k}"`,
    "-----BEGIN " + "PRIVATE KEY-----",
  ];
  const mustIgnore = [
    'headers: { apikey: process.env.TBC_EXCHANGE_RATES_API_KEY }',
    'client_secret = os.environ["TBC_BIS_CLIENT_SECRET"]',
    "Authorization: Basic base64(<CLIENT_ID>:<CLIENT_SECRET>)",
    "Authorization: Bearer <access_token>",
    '"merchantKey": "<MERCHANT_KEY>"',
  ];
  for (const s of mustDetect) if (scanText(s).length === 0) err(`self-test: scanner missed synthetic credential: ${s.slice(0, 24)}…`);
  for (const s of mustIgnore) if (scanText(s).length !== 0) err(`self-test: scanner false positive on placeholder: ${s}`);
  const strictIban = "GE" + "00" + "TB" + "0".repeat(16);
  if (scanText(`acct ${strictIban}`, { strict: true }).length === 0) err("self-test: strict scan missed IBAN");
}

// --scan mode -------------------------------------------------------------
const scanIdx = process.argv.indexOf("--scan");
if (scanIdx !== -1) {
  const dir = path.resolve(process.argv[scanIdx + 1] || ".");
  const n = scanFiles(walk(dir), dir);
  for (const e of errors) console.error(e);
  console.log(`${n} sensitive finding(s) in ${dir}`);
  process.exit(n ? 1 : 0);
}

// full validation ------------------------------------------------------------
const all = walk(ROOT);
const cfg = loadConfig();

// 1. drift
for (const p of checkDrift()) err(`sync: ${p} (run node scripts/sync.mjs)`);

// 2. JSON + marketplaces + manifests
for (const f of all.filter((f) => f.endsWith(".json"))) {
  try { JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { err(`json: ${posix(path.relative(ROOT, f))}: ${e.message}`); }
}
for (const provider of PROVIDERS) {
  const mpPath = path.join(ROOT, MARKETPLACE_FILES[provider]);
  if (!fs.existsSync(mpPath)) { err(`marketplace missing: ${MARKETPLACE_FILES[provider]}`); continue; }
  const mp = JSON.parse(fs.readFileSync(mpPath, "utf8"));
  if (!NAME_RE.test(mp.name || "")) err(`${MARKETPLACE_FILES[provider]}: invalid marketplace name`);
  if (!mp.owner?.name) err(`${MARKETPLACE_FILES[provider]}: owner.name is required`);
  for (const entry of mp.plugins || []) {
    const sourcePath = typeof entry.source === "string" ? entry.source : entry.source?.path;
    if (!sourcePath) { err(`${provider}: ${entry.name}: marketplace entry has no source path`); continue; }
    if (provider === "codex") {
      if (entry.source?.source !== "local" || !sourcePath.startsWith("./")) err(`codex: ${entry.name}: source must be { source: "local", path: "./..." }`);
      if (!entry.policy?.installation || !entry.policy?.authentication || !entry.category) err(`codex: ${entry.name}: policy.installation, policy.authentication and category are required`);
    }
    const dir = path.join(ROOT, sourcePath);
    const manifestFile = path.join(dir, MANIFEST_PATH[provider]);
    if (!fs.existsSync(manifestFile)) { err(`${provider}: ${entry.name}: manifest not found at ${posix(path.relative(ROOT, manifestFile))}`); continue; }
    const m = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    if (m.name !== entry.name) err(`${provider}: manifest name ${m.name} != marketplace entry ${entry.name}`);
    if (!NAME_RE.test(m.name) || m.name.includes("--")) err(`${provider}: invalid plugin name ${m.name}`);
    if (provider !== "codex" && m.version !== entry.version) err(`${provider}: ${m.name}: version mismatch (${m.version} vs ${entry.version})`);
    if (AGENT_PLUGINS_PROVIDERS.has(provider) && m.$schema !== AGENT_PLUGINS_SCHEMA) err(`${provider}: ${m.name}: missing Agent Plugins $schema`);
    if (!fs.existsSync(path.join(dir, "skills"))) err(`${provider}: ${m.name}: no skills/ directory`);
  }
  if ((mp.plugins || []).length !== cfg.plugins.length) err(`${MARKETPLACE_FILES[provider]}: expected ${cfg.plugins.length} plugins`);
}

// 3. skills, commands, links
for (const f of all.filter((f) => path.basename(f) === "SKILL.md")) {
  const r = posix(path.relative(ROOT, f));
  const fm = frontmatter(fs.readFileSync(f, "utf8"));
  if (!fm) { err(`skill: ${r}: missing YAML frontmatter`); continue; }
  const dirName = path.basename(path.dirname(f));
  if (fm.name !== dirName) err(`skill: ${r}: name "${fm.name}" must match folder "${dirName}"`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.name || "") || fm.name.length > 64) err(`skill: ${r}: invalid name`);
  if (!fm.description || fm.description.length > 1024) err(`skill: ${r}: description missing or > 1024 chars (${(fm.description || "").length})`);
}
for (const f of all.filter((f) => /[\\/]commands[\\/][^\\/]+\.md$/.test(f))) {
  const fm = frontmatter(fs.readFileSync(f, "utf8"));
  if (!fm?.description) err(`command: ${posix(path.relative(ROOT, f))}: missing description frontmatter`);
}
for (const f of all.filter((f) => f.endsWith(".md"))) {
  const text = fs.readFileSync(f, "utf8").replace(/```[\s\S]*?```/g, "");
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split("#")[0];
    if (!target || /^[a-z]+:/i.test(target) || target.startsWith("/")) continue;
    if (!fs.existsSync(path.resolve(path.dirname(f), target))) err(`link: ${posix(path.relative(ROOT, f))}: broken relative link ${m[1]}`);
  }
}

// 4. sensitive content
scanFiles(all, ROOT);

// 5. scanner self-test
selfTest();

if (errors.length) {
  console.error(`Validation failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Validation passed: ${all.length} files, ${cfg.plugins.length} plugins x ${PROVIDERS.length} providers, no sensitive content found.`);
