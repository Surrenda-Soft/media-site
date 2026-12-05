import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

interface FeatureCriterion {
  id: string;
  text: string;
  tests: string[];
}

interface FeatureFrontmatter {
  id: string;
  title: string;
  status: string;
  userStory: string;
  criteria: FeatureCriterion[];
}

const REPO_ROOT = process.cwd();
const ACCEPTANCE_DIR = path.join(REPO_ROOT, 'tests', 'acceptance');

function parseFeatureFile(filePath: string): { frontmatter: FeatureFrontmatter; body: string } {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n');
  assert.ok(raw.startsWith('---\n'), `${path.basename(filePath)} must start with ---`);

  const closingIndex = raw.indexOf('\n---\n', 4);
  assert.notEqual(closingIndex, -1, `${path.basename(filePath)} must have a closing --- delimiter`);

  const jsonText = raw.slice(4, closingIndex).trim();
  const frontmatter = JSON.parse(jsonText) as FeatureFrontmatter;
  const body = raw.slice(closingIndex + 5);

  return { frontmatter, body };
}

test('Feature File Contract: all F-001..F-008 acceptance specs are valid and linked to existing tests', () => {
  const files = fs
    .readdirSync(ACCEPTANCE_DIR)
    .filter((name) => /^F-\d{3}-.*\.md$/.test(name))
    .sort();

  assert.ok(files.length >= 8, `Expected at least 8 F-NNN-*.md files, found ${files.length}`);

  for (let i = 0; i < files.length; i++) {
    const filename = files[i];
    const filePath = path.join(ACCEPTANCE_DIR, filename);
    const idMatch = filename.match(/^(F-\d{3})-/);
    assert.ok(idMatch, `Filename ${filename} must start with F-NNN-`);
    const expectedId = idMatch[1];
    const featureNumber = Number.parseInt(expectedId.slice(2), 10);

    const { frontmatter, body } = parseFeatureFile(filePath);

    assert.equal(frontmatter.id, expectedId, `${filename}: frontmatter.id must equal ${expectedId}`);
    assert.equal(typeof frontmatter.title, 'string', `${filename}: title must be a string`);
    assert.ok(frontmatter.title.trim().length > 0, `${filename}: title must not be empty`);
    assert.equal(frontmatter.status, 'ready', `${filename}: status must be "ready"`);
    assert.equal(typeof frontmatter.userStory, 'string', `${filename}: userStory must be a string`);
    assert.ok(
      frontmatter.userStory.startsWith('As a '),
      `${filename}: userStory must follow Connextra format starting with "As a "`
    );

    assert.ok(
      Array.isArray(frontmatter.criteria) && frontmatter.criteria.length > 0,
      `${filename}: criteria must be a non-empty array`
    );

    for (let idx = 0; idx < frontmatter.criteria.length; idx++) {
      const criterion = frontmatter.criteria[idx];
      const expectedCriterionId = `${featureNumber}.${idx + 1}`;
      assert.equal(
        criterion.id,
        expectedCriterionId,
        `${filename}: criterion[${idx}].id must be "${expectedCriterionId}", got "${criterion.id}"`
      );

      assert.match(criterion.text, /\bgiven\b/i, `${filename} (${criterion.id}): text must contain Given`);
      assert.match(criterion.text, /\bwhen\b/i, `${filename} (${criterion.id}): text must contain When`);
      assert.match(criterion.text, /\bthen\b/i, `${filename} (${criterion.id}): text must contain Then`);

      assert.ok(
        Array.isArray(criterion.tests) && criterion.tests.length > 0,
        `${filename} (${criterion.id}): tests[] must be a non-empty array`
      );

      for (const testRelPath of criterion.tests) {
        assert.ok(
          testRelPath.startsWith('tests/unit/') ||
            testRelPath.startsWith('tests/integ/') ||
            testRelPath.startsWith('tests/uat/'),
          `${filename} (${criterion.id}): test path "${testRelPath}" must be under tests/unit/, tests/integ/, or tests/uat/`
        );
        const absTestPath = path.join(REPO_ROOT, testRelPath);
        assert.ok(
          fs.existsSync(absTestPath),
          `${filename} (${criterion.id}): linked test file does not exist on disk: ${testRelPath}`
        );
      }

      const headingRegex = new RegExp(`^###\\s+${expectedCriterionId.replace('.', '\\.')}\\b`, 'm');
      assert.match(
        body,
        headingRegex,
        `${filename}: markdown body must contain heading "### ${expectedCriterionId}"`
      );
    }
  }
});

test('Plan File Contract: all docs/plans/*.md files follow YYYYMMDD-HHMM-<slug>.md with a top-level heading', () => {
  const plansDir = path.join(REPO_ROOT, 'docs', 'plans');
  const planFiles = fs
    .readdirSync(plansDir)
    .filter((name) => name.endsWith('.md') && name !== 'README.md')
    .sort();

  assert.ok(planFiles.length > 0, 'Expected at least one plan file under docs/plans/');
  for (const name of planFiles) {
    assert.match(
      name,
      /^\d{8}-\d{4}-[a-z0-9-]+\.md$/,
      `Plan file "${name}" must match YYYYMMDD-HHMM-<slug>.md`
    );
    const content = fs.readFileSync(path.join(plansDir, name), 'utf8').trim();
    assert.match(content, /^#\s+/m, `Plan file "${name}" must contain a top-level "# " heading`);
  }
});
