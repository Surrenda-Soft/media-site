import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { getStateFilePath } from '../../.agents/hooks/dev-console-gate.mjs';
import { evaluatePlanGate } from '../../scripts/check-plan-gate.mjs';

const ROOT_DIR = process.cwd();
const GATE_SCRIPT = path.join(ROOT_DIR, '.agents', 'hooks', 'dev-console-gate.mjs');

function runHook(payload, cwd = ROOT_DIR) {
  const res = spawnSync('node', [GATE_SCRIPT], {
    cwd,
    input: JSON.stringify(payload),
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, `Hook exited with ${res.status}: ${res.stderr}`);
  return JSON.parse(res.stdout);
}

test('evaluatePlanGate enforces stamped docs/plans artifact whenever src/, functions/, or scripts/ change', () => {
  const docsOnly = evaluatePlanGate(['docs/README.md', 'README.md']);
  assert.equal(docsOnly.ok, true);

  const srcWithoutPlan = evaluatePlanGate(['src/pages/HomePage.tsx']);
  assert.equal(srcWithoutPlan.ok, false);
  assert.deepEqual(srcWithoutPlan.codeFiles, ['src/pages/HomePage.tsx']);

  const functionsWithoutPlan = evaluatePlanGate(['functions/index.js']);
  assert.equal(functionsWithoutPlan.ok, false);

  const scriptsWithPlan = evaluatePlanGate([
    'scripts/check-plan-gate.mjs',
    'docs/plans/20261210-2305-dev-console-mcp-priority-enforcement.md',
  ]);
  assert.equal(scriptsWithPlan.ok, true);
  assert.equal(scriptsWithPlan.planFiles.length, 1);

  const unstampedPlanRejected = evaluatePlanGate([
    'src/pages/HomePage.tsx',
    'docs/plans/README.md',
  ]);
  assert.equal(unstampedPlanRejected.ok, false);
});

test('dev-console-gate.mjs enforces get_task_rules + stamped plan on src/ edits and reminds once on PreInvocation', () => {
  const convId = `test-f020-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const statePath = getStateFilePath(convId);
  const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'f020-gate-repo-'));
  fs.rmSync(statePath, { force: true });

  try {
    execSync('git init', { cwd: tmpRepo, stdio: 'ignore' });
    execSync('git config user.name "Test Runner"', { cwd: tmpRepo, stdio: 'ignore' });
    execSync('git config user.email "test@example.com"', { cwd: tmpRepo, stdio: 'ignore' });
    fs.writeFileSync(path.join(tmpRepo, 'README.md'), '# temp repo\n', 'utf8');
    execSync('git add README.md && git commit -m "init"', { cwd: tmpRepo, stdio: 'ignore' });

    // 1. Unhydrated PreInvocation injects a one-time systemMessage reminder
    const firstPreInv = runHook(
      {
        hookEventName: 'PreInvocation',
        conversationId: convId,
        cwd: tmpRepo,
      },
      tmpRepo
    );
    assert.equal(firstPreInv.injectSteps?.length, 1);
    assert.match(firstPreInv.injectSteps[0].systemMessage.systemMessage, /DEV-CONSOLE MCP PRIORITY #1/);

    // 2. Second PreInvocation without hydration does not spam
    const secondPreInv = runHook(
      {
        hookEventName: 'PreInvocation',
        conversationId: convId,
        cwd: tmpRepo,
      },
      tmpRepo
    );
    assert.deepEqual(secondPreInv, {});

    // 3. Unhydrated PreToolUse on src/ is denied
    const denySrc = runHook(
      {
        hookEventName: 'PreToolUse',
        conversationId: convId,
        cwd: tmpRepo,
        toolCall: {
          name: 'edit_file',
          args: { Path: path.join(tmpRepo, 'src/pages/HomePage.tsx') },
        },
      },
      tmpRepo
    );
    assert.equal(denySrc.decision, 'deny');
    assert.match(denySrc.reason, /get_task_rules/);

    // 4. Unhydrated PreToolUse on docs/plans/ is allowed so the agent can create the plan
    const allowPlan = runHook(
      {
        hookEventName: 'PreToolUse',
        conversationId: convId,
        cwd: tmpRepo,
        toolCall: {
          name: 'write_file',
          args: { Path: path.join(tmpRepo, 'docs/plans/20261211-0100-sample.md') },
        },
      },
      tmpRepo
    );
    assert.equal(allowPlan.decision, 'allow');

    // 5. PostToolUse for dev-console get_task_rules hydrates session state
    const postTool = runHook(
      {
        hookEventName: 'PostToolUse',
        conversationId: convId,
        cwd: tmpRepo,
        toolCall: {
          name: 'call_mcp_tool',
          args: { ServerName: 'dev-console', ToolName: 'get_task_rules' },
        },
      },
      tmpRepo
    );
    assert.deepEqual(postTool, {});

    // 6. Hydrated PreToolUse on src/ without a stamped plan is denied
    const denyNoPlan = runHook(
      {
        hookEventName: 'PreToolUse',
        conversationId: convId,
        cwd: tmpRepo,
        toolCall: {
          name: 'edit_file',
          args: { Path: path.join(tmpRepo, 'src/pages/HomePage.tsx') },
        },
      },
      tmpRepo
    );
    assert.equal(denyNoPlan.decision, 'deny');
    assert.match(denyNoPlan.reason, /docs\/plans\/YYYYMMDD-HHMM-/);

    // 7. Hydrated PreToolUse on src/ is allowed once a stamped plan exists in tmpRepo
    fs.mkdirSync(path.join(tmpRepo, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(tmpRepo, 'docs', 'plans', '20261211-0100-sample.md'), '# Sample Plan\n', 'utf8');
    execSync('git add docs/plans/20261211-0100-sample.md', { cwd: tmpRepo, stdio: 'ignore' });
    const allowSrc = runHook(
      {
        hookEventName: 'PreToolUse',
        conversationId: convId,
        cwd: tmpRepo,
        toolCall: {
          name: 'edit_file',
          args: { Path: path.join(tmpRepo, 'src/pages/HomePage.tsx') },
        },
      },
      tmpRepo
    );
    assert.equal(allowSrc.decision, 'allow');
  } finally {
    fs.rmSync(statePath, { force: true });
    fs.rmSync(tmpRepo, { recursive: true, force: true });
  }
});

test('.agents/hooks.json and .agents/rules/00-dev-console-mcp-first.md are configured', () => {
  const hooksJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, '.agents', 'hooks.json'), 'utf8'));
  const gate = hooksJson['dev-console-mcp-gate'];
  assert.ok(gate, 'dev-console-mcp-gate hook entry exists');
  assert.equal(gate.PreInvocation[0].command, 'node ./hooks/dev-console-gate.mjs');
  assert.equal(gate.PostToolUse[0].matcher, 'call_mcp_tool');
  assert.equal(gate.PreToolUse[0].matcher, 'edit_file|write_file');

  const ruleText = fs.readFileSync(
    path.join(ROOT_DIR, '.agents', 'rules', '00-dev-console-mcp-first.md'),
    'utf8'
  );
  assert.match(ruleText, /^---\r?\ntrigger:\s*always_on/m);
  for (const toolName of [
    'get_dev_console_status',
    'get_task_rules',
    'rag_get_task_context',
    'scaffold_artifact',
    'validate_artifact',
    'get_checklist',
  ]) {
    assert.ok(ruleText.includes(toolName), `Rule should inline signature for ${toolName}`);
  }
});
