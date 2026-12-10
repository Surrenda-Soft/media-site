import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const GATED_SOURCE_RE = /^(src|functions|scripts)\//;
const STAMPED_PLAN_RE = /^docs\/plans\/\d{8}-\d{4}-[a-z0-9-]+\.md$/;

/**
 * Resolve the per-conversation state file path inside the OS temp directory.
 * @param {string | undefined} conversationId
 * @returns {string}
 */
export function getStateFilePath(conversationId) {
  const safeId = (conversationId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(os.tmpdir(), `agy-dev-console-${safeId}.json`);
}

function readState(statePath) {
  try {
    return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  } catch {
    return {};
  }
}

function writeState(statePath, state) {
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
}

function normalizeRelPath(targetPath, cwd) {
  if (!targetPath) return '';
  const baseDir = cwd || process.cwd();
  const absTarget = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(baseDir, targetPath);
  return path.relative(baseDir, absTarget).replace(/\\/g, '/');
}

/**
 * Check whether a stamped plan file exists in git working tree or current branch diff.
 * @param {string} cwd
 * @returns {boolean}
 */
export function hasStampedPlanInRepo(cwd) {
  const execOpts = { cwd: cwd || process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };

  try {
    const statusOut = execSync('git status --porcelain -- docs/plans', execOpts);
    for (const rawLine of statusOut.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      // Handle rename lines ("R  old -> new") or standard ("M  path", "?? path")
      const candidate = line.includes('->') ? line.split('->').pop().trim() : line.replace(/^\S+\s+/, '').trim();
      if (STAMPED_PLAN_RE.test(candidate.replace(/^"|"$/g, ''))) {
        return true;
      }
    }
  } catch {
    // Ignore if not inside a git repo
  }

  for (const baseRef of ['origin/develop', 'develop']) {
    try {
      const diffOut = execSync(`git diff --name-only ${baseRef}...HEAD -- docs/plans`, execOpts);
      for (const rawLine of diffOut.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (STAMPED_PLAN_RE.test(line)) {
          return true;
        }
      }
      break;
    } catch {
      // Try next base ref
    }
  }

  return false;
}

/**
 * Evaluate a single Antigravity lifecycle hook payload.
 * @param {Record<string, any>} payload
 * @param {{ hasStampedPlan?: (cwd: string) => boolean }} [deps]
 * @returns {Record<string, any>}
 */
export function handleHookEvent(payload, deps = {}) {
  const eventName = payload?.hookEventName;
  const cwd = payload?.cwd || payload?.workspacePaths?.[0] || process.cwd();
  const statePath = getStateFilePath(payload?.conversationId);
  const state = readState(statePath);

  if (eventName === 'PostToolUse') {
    const toolCall = payload?.toolCall;
    if (
      toolCall?.name === 'call_mcp_tool' &&
      !payload?.error &&
      toolCall?.args?.ServerName === 'dev-console' &&
      typeof toolCall?.args?.ToolName === 'string'
    ) {
      state[toolCall.args.ToolName] = new Date().toISOString();
      writeState(statePath, state);
    }
    return {};
  }

  if (eventName === 'PreInvocation') {
    if (!state.get_task_rules && !state.reminded) {
      state.reminded = true;
      writeState(statePath, state);
      return {
        injectSteps: [
          {
            systemMessage: {
              systemMessage:
                '[DEV-CONSOLE MCP PRIORITY #1] Before planning, editing, or exiting plan mode (even for small tweaks), call dev-console MCP get_dev_console_status, rag_get_task_context, and get_task_rules, and stamp+validate a durable plan under docs/plans/YYYYMMDD-HHMM-<slug>.md.',
            },
          },
        ],
      };
    }
    return {};
  }

  if (eventName === 'PreToolUse') {
    const toolName = payload?.toolCall?.name;
    if (toolName !== 'edit_file' && toolName !== 'write_file') {
      return { decision: 'allow' };
    }

    const relPath = normalizeRelPath(payload?.toolCall?.args?.Path, cwd);
    if (!relPath || relPath.startsWith('../') || !GATED_SOURCE_RE.test(relPath)) {
      return { decision: 'allow' };
    }

    if (!state.get_task_rules) {
      return {
        decision: 'deny',
        reason:
          'DEV-CONSOLE MCP GATE (Priority #1): Call dev-console MCP get_dev_console_status and get_task_rules before editing source files (no matter how small the change).',
      };
    }

    const checkPlan = deps.hasStampedPlan || hasStampedPlanInRepo;
    if (!checkPlan(cwd)) {
      return {
        decision: 'deny',
        reason:
          'DEV-CONSOLE MCP GATE (Priority #1): Stamp and validate a durable plan under docs/plans/YYYYMMDD-HHMM-<slug>.md (via scaffold_artifact + validate_artifact) and index it in docs/plans/README.md before editing source files.',
      };
    }

    return { decision: 'allow' };
  }

  return {};
}

function main() {
  const raw = fs.readFileSync(0, 'utf8').trim();
  const payload = raw ? JSON.parse(raw) : {};
  const result = handleHookEvent(payload);
  process.stdout.write(JSON.stringify(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
