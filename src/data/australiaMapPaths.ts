import type { AustralianState } from './australianLocations';

/**
 * Equirectangular projection calibrated for Australia (112.5E..154.5E, 10.0S..44.0S)
 * into an 800 x 680 SVG viewBox, including Tasmania.
 */
const LON_MIN = 112.0;
const LON_MAX = 155.0;
const LAT_MAX = -9.5;
const LAT_MIN = -44.2;
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 680;
const PAD_X = 36;
const PAD_Y = 28;

export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const usableW = VIEW_WIDTH - PAD_X * 2;
  const usableH = VIEW_HEIGHT - PAD_Y * 2;
  const x = PAD_X + ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * usableW;
  const y = PAD_Y + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * usableH;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function ptsToPath(coords: readonly [number, number][]): string {
  return (
    coords
      .map(([lat, lng], idx) => {
        const { x, y } = projectLatLng(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

export interface StateShape {
  code: AustralianState;
  name: string;
  path: string;
}

/**
 * Geographically projected state & territory polygons derived from real [lat, lng] boundary coordinates.
 */
export const AUSTRALIA_STATE_SHAPES: readonly StateShape[] = [
  {
    code: 'WA',
    name: 'Western Australia',
    path: ptsToPath([
      [-14.8, 129.0],
      [-13.8, 126.8],
      [-14.3, 125.5],
      [-16.4, 123.0],
      [-17.9, 122.2],
      [-19.8, 119.5],
      [-20.6, 117.1],
      [-21.8, 114.1],
      [-24.8, 113.6],
      [-27.7, 114.1],
      [-31.9, 115.7],
      [-34.4, 115.1],
      [-35.1, 117.9],
      [-33.9, 121.9],
      [-32.2, 126.0],
      [-31.7, 129.0],
    ]),
  },
  {
    code: 'NT',
    name: 'Northern Territory',
    path: ptsToPath([
      [-14.8, 129.0],
      [-12.5, 130.3],
      [-11.4, 132.5],
      [-12.2, 136.8],
      [-14.8, 135.7],
      [-16.5, 138.0],
      [-26.0, 138.0],
      [-26.0, 129.0],
    ]),
  },
  {
    code: 'SA',
    name: 'South Australia',
    path: ptsToPath([
      [-26.0, 129.0],
      [-26.0, 141.0],
      [-38.0, 141.0],
      [-37.5, 139.9],
      [-35.6, 138.6],
      [-34.9, 138.5],
      [-33.5, 137.9],
      [-35.0, 135.8],
      [-32.6, 134.1],
      [-32.0, 132.1],
      [-31.7, 129.0],
    ]),
  },
  {
    code: 'QLD',
    name: 'Queensland',
    path: ptsToPath([
      [-16.5, 138.0],
      [-17.6, 140.8],
      [-14.5, 141.5],
      [-10.7, 142.5],
      [-12.8, 143.5],
      [-15.5, 145.3],
      [-16.9, 145.8],
      [-19.2, 146.8],
      [-21.1, 149.2],
      [-23.5, 150.8],
      [-25.3, 152.9],
      [-27.5, 153.2],
      [-28.16, 153.55],
      [-29.0, 149.0],
      [-29.0, 141.0],
      [-26.0, 141.0],
      [-26.0, 138.0],
    ]),
  },
  {
    code: 'NSW',
    name: 'New South Wales',
    path: ptsToPath([
      [-29.0, 141.0],
      [-29.0, 149.0],
      [-28.16, 153.55],
      [-29.9, 153.2],
      [-31.5, 152.9],
      [-32.9, 151.8],
      [-33.9, 151.3],
      [-34.5, 150.9],
      [-36.2, 150.1],
      [-37.5, 149.98],
      [-36.1, 147.0],
      [-35.8, 144.9],
      [-34.1, 141.0],
    ]),
  },
  {
    code: 'VIC',
    name: 'Victoria',
    path: ptsToPath([
      [-34.1, 141.0],
      [-35.8, 144.9],
      [-36.1, 147.0],
      [-37.5, 149.98],
      [-38.2, 147.4],
      [-39.0, 146.4],
      [-38.4, 145.0],
      [-37.85, 144.9],
      [-38.4, 144.0],
      [-38.4, 142.4],
      [-38.0, 141.0],
    ]),
  },
  {
    code: 'ACT',
    name: 'Australian Capital Territory',
    path: ptsToPath([
      [-35.12, 148.95],
      [-35.12, 149.38],
      [-35.85, 149.25],
      [-35.85, 148.82],
    ]),
  },
  {
    code: 'TAS',
    name: 'Tasmania',
    path: ptsToPath([
      [-40.7, 144.7],
      [-41.1, 146.4],
      [-40.8, 148.3],
      [-42.1, 148.3],
      [-43.2, 147.9],
      [-43.6, 146.8],
      [-42.9, 145.4],
      [-41.6, 144.9],
    ]),
  },
];
