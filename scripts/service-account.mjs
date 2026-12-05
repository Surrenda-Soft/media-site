/**
 * Parse a Firebase service account JSON string or file contents, handling
 * UTF-8 BOMs (e.g. from Windows PowerShell) and optional base64 encoding.
 * Never logs secret contents on failure.
 */
export function parseServiceAccountJson(raw) {
  if (typeof raw !== 'string') {
    throw new Error('Service account payload must be a string.');
  }
  const cleaned = raw.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    throw new Error('Service account payload is empty.');
  }

  let jsonText = cleaned;
  if (!cleaned.startsWith('{')) {
    jsonText = Buffer.from(cleaned, 'base64').toString('utf8').replace(/^\uFEFF/, '').trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid service account JSON payload.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Service account payload must decode to a JSON object.');
  }
  return parsed;
}
