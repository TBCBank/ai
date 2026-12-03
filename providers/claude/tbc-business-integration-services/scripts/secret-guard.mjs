#!/usr/bin/env node
// Claude Code hook: blocks hardcoded TBC Bank credentials.
//   PreToolUse (Write|Edit|MultiEdit|NotebookEdit): stops the agent from writing
//     literal API keys, client secrets, tokens, merchant keys or private keys to files.
//   UserPromptSubmit: stops a prompt that contains such credentials from being sent
//     to the model.
// Exit code 2 blocks the action; the stderr message explains why.
// Set TBC_SECRET_GUARD=off to disable temporarily.
import { scanText } from "./sensitive-patterns.mjs";

const ENV_FILE = /(^|[\\/])\.env(\.[^\\/]*)?$/i;
const ENV_TEMPLATE = /\.(example|sample|template|dist)$/i;

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

function collectToolText(input = {}) {
  const parts = [input.content, input.new_string, input.new_source];
  if (Array.isArray(input.edits)) for (const e of input.edits) parts.push(e?.new_string);
  return parts.filter((p) => typeof p === "string").join("\n");
}

function report(findings, where) {
  const lines = findings.slice(0, 10).map((f) => `  - ${f.description} (line ${f.line}): ${f.excerpt}`);
  return [
    `TBC secret guard blocked this ${where}: it contains what looks like a hardcoded credential.`,
    ...lines,
    "Load credentials from environment variables or a secret manager and use placeholders such as <CLIENT_SECRET> in code and examples.",
    "If a real secret was exposed, rotate it in the TBC developer portal or Business Internet Banking.",
    "Add the comment 'tbc-scan:allow' on a line only if it is a confirmed false positive.",
  ].join("\n");
}

async function main() {
  if ((process.env.TBC_SECRET_GUARD || "").toLowerCase() === "off") return 0;
  let payload;
  try {
    payload = JSON.parse(await readStdin());
  } catch {
    return 0;
  }

  if (payload.hook_event_name === "UserPromptSubmit") {
    const findings = scanText(String(payload.prompt || ""));
    if (findings.length) {
      process.stderr.write(report(findings, "prompt") + "\nRemove the secret from your message and try again.\n");
      return 2;
    }
    return 0;
  }

  const input = payload.tool_input || {};
  const filePath = String(input.file_path || input.notebook_path || "");
  if (ENV_FILE.test(filePath) && !ENV_TEMPLATE.test(filePath)) return 0;

  const findings = scanText(collectToolText(input));
  if (findings.length) {
    process.stderr.write(report(findings, `write to ${filePath || "file"}`) + "\n");
    return 2;
  }
  return 0;
}

main().then((code) => process.exit(code), () => process.exit(0));
