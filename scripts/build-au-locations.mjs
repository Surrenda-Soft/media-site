import fs from 'node:fs';
import path from 'node:path';

/**
 * Fetches the open-licensed Australian postcodes & localities dataset,
 * normalizes it into compact tuples `[id, suburb, postcode, state, lat, lng]`,
 * preserves all 82 starter IDs, and writes `public/data/au-locations.json`.
 */

const SOURCE_URL =
  'https://raw.githubusercontent.com/matthewproctor/australianpostcodes/master/australian_postcodes.json';

const VALID_STATES = new Set(['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT']);

function slugifySuburb(suburb) {
  return suburb
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toTitleCase(str) {
  return str
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, ch) => ch.toUpperCase());
}

// Parse starter IDs from src/data/australianLocations.ts so existing IDs never drift
function loadStarterLocations() {
  const src = fs.readFileSync(path.resolve('src/data/australianLocations.ts'), 'utf8');
  const entries = [];
  const regex =
    /\{\s*id:\s*'([^']+)',\s*suburb:\s*'([^']+)',\s*postcode:\s*'([^']+)',\s*state:\s*'([^']+)',\s*lat:\s*(-?\d+(?:\.\d+)?),\s*lng:\s*(-?\d+(?:\.\d+)?)\s*\}/g;
  let match;
  while ((match = regex.exec(src)) !== null) {
    entries.push({
      id: match[1],
      suburb: match[2],
      postcode: match[3],
      state: match[4],
      lat: Number(match[5]),
      lng: Number(match[6]),
    });
  }
  return entries;
}

async function main() {
  console.log('Fetching Australian postcodes dataset...');
  const res = await fetch(SOURCE_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${SOURCE_URL} (${res.status})`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) {
    throw new Error('Unexpected dataset format (expected JSON array)');
  }

  const starter = loadStarterLocations();
  const byKey = new Map();
  const usedIds = new Set();

  for (const loc of starter) {
    const key = `${loc.postcode}|${loc.suburb.toLowerCase()}|${loc.state}`;
    byKey.set(key, [loc.id, loc.suburb, loc.postcode, loc.state, loc.lat, loc.lng]);
    usedIds.add(loc.id);
  }

  for (const row of rows) {
    const state = String(row.state ?? '').trim().toUpperCase();
    const postcode = String(row.postcode ?? '').trim().padStart(4, '0');
    const rawSuburb = String(row.locality ?? '').trim();
    const lat = Number(row.lat);
    const lng = Number(row.long ?? row.lng);

    if (!VALID_STATES.has(state)) continue;
    if (!/^[0-9]{4}$/.test(postcode)) continue;
    if (!rawSuburb) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    // Keep within mainland Australia + Tasmania bounding box
    if (lat < -44.0 || lat > -9.8 || lng < 112.5 || lng > 154.5) continue;

    const suburb = toTitleCase(rawSuburb);
    const key = `${postcode}|${suburb.toLowerCase()}|${state}`;
    if (byKey.has(key)) continue;

    let id = `${state.toLowerCase()}-${postcode}-${slugifySuburb(suburb)}`;
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix += 1;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    byKey.set(key, [
      id,
      suburb,
      postcode,
      state,
      Math.round(lat * 10000) / 10000,
      Math.round(lng * 10000) / 10000,
    ]);
  }

  const tuples = Array.from(byKey.values()).sort((a, b) =>
    a[2] === b[2] ? a[1].localeCompare(b[1]) : a[2].localeCompare(b[2])
  );

  const outDir = path.resolve('public/data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'au-locations.json');
  fs.writeFileSync(outPath, JSON.stringify(tuples), 'utf8');

  const sizeKb = Math.round((fs.statSync(outPath).size / 1024) * 10) / 10;
  console.log(`Wrote ${tuples.length} Australian localities to ${outPath} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
