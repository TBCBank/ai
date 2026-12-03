// Shared sensitive-content detection for TBC Bank AI plugins.
// Used by scripts/validate.mjs (strict repository scan) and by the Claude Code
// secret-guard hook (credential scan of agent writes and user prompts).
// This file contains detection patterns only. It must never contain real values.

const PLACEHOLDER = /^(?:<[^>]*>|\$\{[^}]*\}|\{\{[^}]*\}\}|\*+|x{4,}|your[_-].*|example.*|placeholder.*|changeme|redacted)$/i;

const hasLetterAndDigit = (v) => /[A-Za-z]/.test(v) && /\d/.test(v);

// Credential rules: always blocking, in every context.
export const CREDENTIAL_RULES = [
  {
    id: "private-key",
    description: "Private key block",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/g,
  },
  {
    id: "api-key-literal",
    description: "Literal API key value (apikey / api_key / x-api-key)",
    regex: /\b(?:x-)?api[-_]?key\b["']?\s*[:=,]\s*["']?([A-Za-z0-9_\-]{16,})/gi,
    check: (m) => hasLetterAndDigit(m[1]),
  },
  {
    id: "client-secret-literal",
    description: "Literal client/API secret",
    regex: /\b(?:client[-_]?secret|api[-_]?secret)\b["']?\s*[:=,]\s*["']?([A-Za-z0-9_\-+/=.]{8,})/gi,
    check: (m) => hasLetterAndDigit(m[1]) && !PLACEHOLDER.test(m[1]),
  },
  {
    id: "client-id-literal",
    description: "Literal OAuth client ID",
    regex: /\bclient[-_]?id\b["']?\s*[:=,]\s*["']?([A-Za-z0-9_\-]{16,})/gi,
    check: (m) => hasLetterAndDigit(m[1]),
  },
  {
    id: "basic-auth-literal",
    description: "Literal HTTP Basic credentials",
    regex: /\bBasic\s+([A-Za-z0-9+/]{16,}={0,2})(?![A-Za-z0-9(])/g,
  },
  {
    id: "bearer-token-literal",
    description: "Literal bearer/access token",
    regex: /\bBearer\s+([A-Za-z0-9\-_.~+/]{20,}=*)/g,
    check: (m) => hasLetterAndDigit(m[1]),
  },
  {
    id: "access-token-literal",
    description: "Literal access_token value",
    regex: /["']?access_token["']?\s*[:=]\s*["']([A-Za-z0-9\-_.~+/]{16,})["']/gi,
    check: (m) => hasLetterAndDigit(m[1]),
  },
  {
    id: "merchant-key-literal",
    description: "Literal installment merchantKey",
    regex: /\bmerchant[-_]?key\b["']?\s*[:=,]\s*["']([^"'\s]{6,})["']/gi,
    check: (m) => !PLACEHOLDER.test(m[1]),
  },
  {
    id: "merchant-key-shape",
    description: "Value shaped like a TBC installment merchant key",
    regex: /\b\d{9}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  },
];

// Content rules: blocking in the strict repository scan only. These catch
// customer/bank data and non-public infrastructure that must not be shipped
// in public plugin content.
export const CONTENT_RULES = [
  {
    id: "iban",
    description: "IBAN / account number (use <IBAN> placeholders)",
    regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g,
    check: (m) => (m[0].match(/\d/g) || []).length >= 8,
  },
  {
    id: "uuid",
    description: "Literal UUID (session IDs, merchant keys) - use <uuid>",
    regex: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  },
  {
    id: "long-number",
    description: "9+ digit number (tax code, personal number, account or document ID)",
    regex: /(?<![\w.-])\d{9,}(?![\w-])/g,
  },
  {
    id: "email",
    description: "E-mail address (link to the public docs page instead)",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    id: "private-ip",
    description: "Private / loopback IP address",
    regex: /\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|127\.0)\.\d{1,3}\.\d{1,3}\b/g,
  },
  {
    id: "internal-host",
    description: "Internal host name",
    regex: /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:local|internal|corp|lan|intra|intranet)\b/gi,
  },
  {
    id: "classification-marker",
    description: "Confidentiality marker (internal document leaked?)",
    regex: /\b(?:confidential|internal use only|do not distribute|for internal use|strictly private)\b/gi,
  },
];

export const ALLOWED_HOSTS = new Set([
  "developers.tbcbank.ge",
  "test-api.tbcbank.ge",
  "api.tbcbank.ge",
  "myapps.tbcbank.ge",
  "tbconline.ge",
  "tbcganvadeba.ge",
  "github.com",
  "raw.githubusercontent.com",
  "agentskills.io",
  "agent-plugins.org",
  "docs.github.com",
  "code.visualstudio.com",
  "docs.claude.com",
  "code.claude.com",
  "cursor.com",
  "docs.grok.com",
  "opensource.org",
  "www.contributor-covenant.org",
]);

const URL_REGEX = /\bhttps?:\/\/([A-Za-z0-9.-]+)(?::\d+)?/g;
const ALLOW_MARKER = "tbc-scan:allow";

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function redact(value) {
  if (value.length <= 8) return "*".repeat(value.length);
  return `${value.slice(0, 3)}…${"*".repeat(4)}…${value.slice(-2)}`;
}

/**
 * Scan text for sensitive content.
 * @param {string} text
 * @param {{ strict?: boolean }} [opts] strict=true also applies CONTENT_RULES and the URL host allow-list.
 * @returns {{ rule: string, description: string, line: number, excerpt: string }[]}
 */
export function scanText(text, { strict = false } = {}) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  const rules = strict ? [...CREDENTIAL_RULES, ...CONTENT_RULES] : CREDENTIAL_RULES;

  for (const rule of rules) {
    rule.regex.lastIndex = 0;
    for (const m of text.matchAll(rule.regex)) {
      if (rule.check && !rule.check(m)) continue;
      const line = lineOf(text, m.index);
      if ((lines[line - 1] || "").includes(ALLOW_MARKER)) continue;
      findings.push({ rule: rule.id, description: rule.description, line, excerpt: redact(m[0]) });
    }
  }

  if (strict) {
    for (const m of text.matchAll(URL_REGEX)) {
      const host = m[1].toLowerCase().replace(/\.$/, "");
      if (ALLOWED_HOSTS.has(host)) continue;
      const line = lineOf(text, m.index);
      if ((lines[line - 1] || "").includes(ALLOW_MARKER)) continue;
      findings.push({ rule: "non-allowlisted-host", description: `URL host not in allow-list: ${host}`, line, excerpt: host });
    }
  }
  return findings;
}
