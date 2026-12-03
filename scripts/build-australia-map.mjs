import fs from 'node:fs';
import path from 'node:path';

/**
 * Fetches an open-licensed Australian states GeoJSON, simplifies rings with
 * Douglas-Peucker (~0.08 deg), projects through `projectLatLng` into 800x680 SVG,
 * and writes `src/data/australiaMapPaths.ts`.
 */

const STATES_GEOJSON_URL =
  'https://raw.githubusercontent.com/rowanhogan/australian-states/master/states.geojson';

const LON_MIN = 112.0;
const LON_MAX = 155.0;
const LAT_MAX = -9.5;
const LAT_MIN = -44.2;
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 680;
const PAD_X = 36;
const PAD_Y = 28;

function projectLatLng(lat, lng) {
  const usableW = VIEW_WIDTH - PAD_X * 2;
  const usableH = VIEW_HEIGHT - PAD_Y * 2;
  const x = PAD_X + ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * usableW;
  const y = PAD_Y + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * usableH;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function perpDist(pt, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (dx === 0 && dy === 0) {
    return Math.hypot(pt[0] - a[0], pt[1] - a[1]);
  }
  const t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / (dx * dx + dy * dy);
  const px = a[0] + t * dx;
  const py = a[1] + t * dy;
  return Math.hypot(pt[0] - px, pt[1] - py);
}

function douglasPeucker(pts, tolerance) {
  if (pts.length <= 3) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i += 1) {
    const d = perpDist(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > tolerance) {
    const left = douglasPeucker(pts.slice(0, index + 1), tolerance);
    const right = douglasPeucker(pts.slice(index), tolerance);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

function ringArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(area) / 2;
}

function inMainBounds([lng, lat]) {
  return lng >= 112.0 && lng <= 155.0 && lat >= -44.2 && lat <= -9.5;
}

function ringToSvgPath(ring, tolerance = 0.085) {
  const simplified = douglasPeucker(ring, tolerance);
  if (simplified.length < 4) return '';
  return (
    simplified
      .map(([lng, lat], idx) => {
        const { x, y } = projectLatLng(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

const STATE_NAME_MAP = new Map([
  ['New South Wales', { code: 'NSW', name: 'New South Wales' }],
  ['Victoria', { code: 'VIC', name: 'Victoria' }],
  ['Queensland', { code: 'QLD', name: 'Queensland' }],
  ['Western Australia', { code: 'WA', name: 'Western Australia' }],
  ['South Australia', { code: 'SA', name: 'South Australia' }],
  ['Tasmania', { code: 'TAS', name: 'Tasmania' }],
  ['Australian Capital Territory', { code: 'ACT', name: 'Australian Capital Territory' }],
  ['Northern Territory', { code: 'NT', name: 'Northern Territory' }],
]);

async function main() {
  console.log('Fetching Australian states GeoJSON...');
  const res = await fetch(STATES_GEOJSON_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${STATES_GEOJSON_URL} (${res.status})`);
  }
  const geo = await res.json();
  if (!Array.isArray(geo?.features)) {
    throw new Error('Unexpected GeoJSON structure');
  }

  const stateShapes = [];

  for (const feature of geo.features) {
    const rawName = String(feature.properties?.STATE_NAME ?? feature.properties?.name ?? '').trim();
    const mapped = STATE_NAME_MAP.get(rawName);
    if (!mapped) continue;

    const geom = feature.geometry;
    const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];

    const pathParts = [];
    for (const poly of polygons) {
      const outer = poly[0];
      if (!outer || outer.length < 4) continue;
      if (!outer.every(inMainBounds)) continue;
      // Keep mainland/Tasmania and notable islands (e.g. Kangaroo Island, Melville, King, Flinders)
      const area = ringArea(outer);
      if (area < 0.04 && mapped.code !== 'ACT') continue;
      const d = ringToSvgPath(outer, mapped.code === 'ACT' ? 0.02 : 0.085);
      if (d) pathParts.push(d);
    }

    if (pathParts.length > 0) {
      stateShapes.push({
        code: mapped.code,
        name: mapped.name,
        path: pathParts.join(' '),
      });
    }
  }

  const order = ['WA', 'NT', 'SA', 'QLD', 'NSW', 'VIC', 'ACT', 'TAS'];
  stateShapes.sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));

  if (stateShapes.length !== 8) {
    throw new Error(`Expected 8 state shapes, got ${stateShapes.length}`);
  }

  const outContent = `import type { AustralianState } from './australianLocations';

/**
 * Equirectangular projection calibrated for Australia (112.0E..155.0E, 9.5S..44.2S)
 * into an 800 x 680 SVG viewBox, including Tasmania.
 */
const LON_MIN = ${LON_MIN};
const LON_MAX = ${LON_MAX};
const LAT_MAX = ${LAT_MAX};
const LAT_MIN = ${LAT_MIN};
const VIEW_WIDTH = ${VIEW_WIDTH};
const VIEW_HEIGHT = ${VIEW_HEIGHT};
const PAD_X = ${PAD_X};
const PAD_Y = ${PAD_Y};

export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const usableW = VIEW_WIDTH - PAD_X * 2;
  const usableH = VIEW_HEIGHT - PAD_Y * 2;
  const x = PAD_X + ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * usableW;
  const y = PAD_Y + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * usableH;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export interface StateShape {
  code: AustralianState;
  name: string;
  path: string;
}

/**
 * High-detail Australian state & territory coastline polygons projected from GeoJSON.
 */
export const AUSTRALIA_STATE_SHAPES: readonly StateShape[] = ${JSON.stringify(stateShapes, null, 2)};
`;

  const outPath = path.resolve('src/data/australiaMapPaths.ts');
  fs.writeFileSync(outPath, outContent, 'utf8');
  const sizeKb = Math.round((fs.statSync(outPath).size / 1024) * 10) / 10;
  console.log(`Wrote ${stateShapes.length} detailed state shapes to ${outPath} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
