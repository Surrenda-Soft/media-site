import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Backend targets deploy before hosting so rules/functions are live when frontend rolls out
export const ORDERED_DEPLOY_TARGETS = [
  'firestore:rules',
  'firestore:indexes',
  'storage',
  'functions',
  'hosting',
];

const HOSTING_PATTERNS = [
  /^src\//,
  /^public\//,
  /^index\.html$/,
  /^vite\.config\./,
  /^tsconfig\./,
  /^package\.json$/,
  /^package-lock\.json$/,
  /^firebase\.json$/,
  /^\.env\.example$/,
];

export function detectDeployTargets(changedFiles) {
  const matched = new Set();

  for (const rawPath of changedFiles) {
    const filePath = String(rawPath ?? '')
      .trim()
      .replace(/\\/g, '/');
    if (!filePath) continue;

    if (filePath === 'firestore.rules') {
      matched.add('firestore:rules');
      continue;
    }
    if (filePath === 'firestore.indexes.json') {
      matched.add('firestore:indexes');
      continue;
    }
    if (filePath === 'storage.rules') {
      matched.add('storage');
      continue;
    }
    if (filePath.startsWith('functions/')) {
      matched.add('functions');
      continue;
    }
    if (HOSTING_PATTERNS.some((re) => re.test(filePath))) {
      matched.add('hosting');
    }
  }

  return ORDERED_DEPLOY_TARGETS.filter((target) => matched.has(target));
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  let files = [];

  if (args.includes('--stdin')) {
    const stdinText = fs.readFileSync(0, 'utf8');
    files = stdinText.split(/\r?\n/).filter(Boolean);
  } else {
    files = args;
  }

  const targets = detectDeployTargets(files);
  process.stdout.write(targets.join(','));
}
