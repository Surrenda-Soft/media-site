import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const deployWorkflowPath = path.resolve(process.cwd(), '.github/workflows/deploy.yml');
const deployWorkflow = fs.readFileSync(deployWorkflowPath, 'utf8');

function getJobBlock(yml: string, jobName: string): string {
  const start = yml.indexOf(`  ${jobName}:`);
  assert.notEqual(start, -1, `Expected ${jobName} job in .github/workflows/deploy.yml`);
  const nextJobMatch = yml.slice(start + 1).search(/\n {2}[a-zA-Z0-9_-]+:\s*\n/);
  return nextJobMatch === -1 ? yml.slice(start) : yml.slice(start, start + 1 + nextJobMatch);
}

test('notify_client_production depends on verify and deploy succeeding on push to main', () => {
  const block = getJobBlock(deployWorkflow, 'notify_client_production');
  assert.match(block, /needs:\s*\[verify,\s*deploy\]/);
  assert.match(block, /success\(\)/);
  assert.match(block, /github\.event_name\s*==\s*'push'/);
  assert.match(block, /github\.ref\s*==\s*'refs\/heads\/main'/);
  assert.doesNotMatch(block, /refs\/heads\/develop/);
  assert.doesNotMatch(block, /pull_request/);
});

test('notify_client_production uses dawidd6/action-send-mail@v3 with GitHub Secrets and graceful skip', () => {
  const block = getJobBlock(deployWorkflow, 'notify_client_production');
  assert.match(block, /id:\s*smtp_check/);
  assert.match(block, /if:\s*steps\.smtp_check\.outputs\.ready\s*==\s*'true'/);
  assert.match(block, /uses:\s*dawidd6\/action-send-mail@v3/);
  assert.match(block, /secrets\.SMTP_HOST/);
  assert.match(block, /secrets\.SMTP_USERNAME/);
  assert.match(block, /secrets\.SMTP_PASSWORD/);
  assert.match(block, /secrets\.CLIENT_NOTIFY_EMAIL/);
  assert.match(block, /subject:\s*Good Deed Day production deployment completed successfully/);
});

test('test_client_email runs only on workflow_dispatch with test_email_to and never touches CLIENT_NOTIFY_EMAIL', () => {
  const block = getJobBlock(deployWorkflow, 'test_client_email');
  assert.match(block, /if:\s*github\.event_name\s*==\s*'workflow_dispatch'\s*&&\s*inputs\.test_email_to\s*!=\s*''/);
  assert.match(block, /to:\s*\$\{\{\s*inputs\.test_email_to\s*\}\}/);
  assert.doesNotMatch(block, /CLIENT_NOTIFY_EMAIL/);
});
