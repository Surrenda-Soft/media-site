export type AustralianState = 'NSW' | 'VIC' | 'QLD' | 'WA' | 'SA' | 'TAS' | 'ACT' | 'NT';

export interface AustralianLocation {
  id: string;
  suburb: string;
  postcode: string;
  state: AustralianState;
  lat: number;
  lng: number;
}

export const AUSTRALIAN_STATES: readonly { code: AustralianState; name: string }[] = [
  { code: 'NSW', name: 'New South Wales' },
  { code: 'VIC', name: 'Victoria' },
  { code: 'QLD', name: 'Queensland' },
  { code: 'WA', name: 'Western Australia' },
  { code: 'SA', name: 'South Australia' },
  { code: 'TAS', name: 'Tasmania' },
  { code: 'ACT', name: 'Australian Capital Territory' },
  { code: 'NT', name: 'Northern Territory' },
];

/**
 * Curated reference subset of Australian postcodes & localities across all 8 states & territories.
 * In Stage 05 production, this is backed by the full licensed ABS / Australia Post dataset in Firestore.
 */
export const AUSTRALIAN_LOCATIONS: readonly AustralianLocation[] = [
  // New South Wales
  { id: 'nsw-2026-bondi', suburb: 'Bondi Beach', postcode: '2026', state: 'NSW', lat: -33.8915, lng: 151.2767 },
  { id: 'nsw-2026-bondi-north', suburb: 'North Bondi', postcode: '2026', state: 'NSW', lat: -33.8842, lng: 151.2815 },
  { id: 'nsw-2022-bondi-jct', suburb: 'Bondi Junction', postcode: '2022', state: 'NSW', lat: -33.8916, lng: 151.2477 },
  { id: 'nsw-2000-sydney', suburb: 'Sydney', postcode: '2000', state: 'NSW', lat: -33.8688, lng: 151.2093 },
  { id: 'nsw-2095-manly', suburb: 'Manly', postcode: '2095', state: 'NSW', lat: -33.7969, lng: 151.284 },
  { id: 'nsw-2034-coogee', suburb: 'Coogee', postcode: '2034', state: 'NSW', lat: -33.9201, lng: 151.2564 },
  { id: 'nsw-2150-parramatta', suburb: 'Parramatta', postcode: '2150', state: 'NSW', lat: -33.815, lng: 151.0011 },
  { id: 'nsw-2170-liverpool', suburb: 'Liverpool', postcode: '2170', state: 'NSW', lat: -33.9209, lng: 150.9231 },
  { id: 'nsw-2750-penrith', suburb: 'Penrith', postcode: '2750', state: 'NSW', lat: -33.7511, lng: 150.6942 },
  { id: 'nsw-2560-campbelltown', suburb: 'Campbelltown', postcode: '2560', state: 'NSW', lat: -34.065, lng: 150.8142 },
  { id: 'nsw-2077-hornsby', suburb: 'Hornsby', postcode: '2077', state: 'NSW', lat: -33.7024, lng: 151.0992 },
  { id: 'nsw-2230-cronulla', suburb: 'Cronulla', postcode: '2230', state: 'NSW', lat: -34.0574, lng: 151.1522 },
  { id: 'nsw-2300-newcastle', suburb: 'Newcastle', postcode: '2300', state: 'NSW', lat: -32.9283, lng: 151.7817 },
  { id: 'nsw-2500-wollongong', suburb: 'Wollongong', postcode: '2500', state: 'NSW', lat: -34.4278, lng: 150.8931 },
  { id: 'nsw-2250-gosford', suburb: 'Gosford', postcode: '2250', state: 'NSW', lat: -33.4267, lng: 151.3417 },
  { id: 'nsw-2481-byron-bay', suburb: 'Byron Bay', postcode: '2481', state: 'NSW', lat: -28.6474, lng: 153.602 },
  { id: 'nsw-2450-coffs-harbour', suburb: 'Coffs Harbour', postcode: '2450', state: 'NSW', lat: -30.2963, lng: 153.1135 },
  { id: 'nsw-2444-port-macquarie', suburb: 'Port Macquarie', postcode: '2444', state: 'NSW', lat: -31.4308, lng: 152.9089 },
  { id: 'nsw-2340-tamworth', suburb: 'Tamworth', postcode: '2340', state: 'NSW', lat: -31.0927, lng: 150.932 },
  { id: 'nsw-2830-dubbo', suburb: 'Dubbo', postcode: '2830', state: 'NSW', lat: -32.2569, lng: 148.6011 },
  { id: 'nsw-2800-orange', suburb: 'Orange', postcode: '2800', state: 'NSW', lat: -33.2833, lng: 149.1 },
  { id: 'nsw-2795-bathurst', suburb: 'Bathurst', postcode: '2795', state: 'NSW', lat: -33.4177, lng: 149.581 },
  { id: 'nsw-2650-wagga', suburb: 'Wagga Wagga', postcode: '2650', state: 'NSW', lat: -35.1082, lng: 147.3598 },
  { id: 'nsw-2640-albury', suburb: 'Albury', postcode: '2640', state: 'NSW', lat: -36.0737, lng: 146.9135 },
  { id: 'nsw-2880-broken-hill', suburb: 'Broken Hill', postcode: '2880', state: 'NSW', lat: -31.9539, lng: 141.4539 },

  // Victoria
  { id: 'vic-3000-melbourne', suburb: 'Melbourne', postcode: '3000', state: 'VIC', lat: -37.8136, lng: 144.9631 },
  { id: 'vic-3182-st-kilda', suburb: 'St Kilda', postcode: '3182', state: 'VIC', lat: -37.8679, lng: 144.9809 },
  { id: 'vic-3121-richmond', suburb: 'Richmond', postcode: '3121', state: 'VIC', lat: -37.823, lng: 144.998 },
  { id: 'vic-3128-box-hill', suburb: 'Box Hill', postcode: '3128', state: 'VIC', lat: -37.8189, lng: 145.123 },
  { id: 'vic-3175-dandenong', suburb: 'Dandenong', postcode: '3175', state: 'VIC', lat: -37.9875, lng: 145.2148 },
  { id: 'vic-3199-frankston', suburb: 'Frankston', postcode: '3199', state: 'VIC', lat: -38.1414, lng: 145.1225 },
  { id: 'vic-3220-geelong', suburb: 'Geelong', postcode: '3220', state: 'VIC', lat: -38.1499, lng: 144.3617 },
  { id: 'vic-3350-ballarat', suburb: 'Ballarat', postcode: '3350', state: 'VIC', lat: -37.5622, lng: 143.8503 },
  { id: 'vic-3550-bendigo', suburb: 'Bendigo', postcode: '3550', state: 'VIC', lat: -36.757, lng: 144.2794 },
  { id: 'vic-3630-shepparton', suburb: 'Shepparton', postcode: '3630', state: 'VIC', lat: -36.3833, lng: 145.4 },
  { id: 'vic-3500-mildura', suburb: 'Mildura', postcode: '3500', state: 'VIC', lat: -34.208, lng: 142.1246 },
  { id: 'vic-3280-warrnambool', suburb: 'Warrnambool', postcode: '3280', state: 'VIC', lat: -38.3818, lng: 142.4879 },
  { id: 'vic-3844-traralgon', suburb: 'Traralgon', postcode: '3844', state: 'VIC', lat: -38.1956, lng: 146.5403 },

  // Queensland
  { id: 'qld-4000-brisbane', suburb: 'Brisbane', postcode: '4000', state: 'QLD', lat: -27.4698, lng: 153.0251 },
  { id: 'qld-4101-south-brisbane', suburb: 'South Brisbane', postcode: '4101', state: 'QLD', lat: -27.4793, lng: 153.0189 },
  { id: 'qld-4217-surfers-paradise', suburb: 'Surfers Paradise', postcode: '4217', state: 'QLD', lat: -28.0027, lng: 153.429 },
  { id: 'qld-4215-southport', suburb: 'Southport', postcode: '4215', state: 'QLD', lat: -27.9672, lng: 153.4003 },
  { id: 'qld-4558-maroochydore', suburb: 'Maroochydore', postcode: '4558', state: 'QLD', lat: -26.6561, lng: 153.0908 },
  { id: 'qld-4567-noosa-heads', suburb: 'Noosa Heads', postcode: '4567', state: 'QLD', lat: -26.3958, lng: 153.0913 },
  { id: 'qld-4350-toowoomba', suburb: 'Toowoomba', postcode: '4350', state: 'QLD', lat: -27.5598, lng: 151.9507 },
  { id: 'qld-4305-ipswich', suburb: 'Ipswich', postcode: '4305', state: 'QLD', lat: -27.6167, lng: 152.7667 },
  { id: 'qld-4670-bundaberg', suburb: 'Bundaberg', postcode: '4670', state: 'QLD', lat: -24.8661, lng: 152.3489 },
  { id: 'qld-4700-rockhampton', suburb: 'Rockhampton', postcode: '4700', state: 'QLD', lat: -23.3791, lng: 150.51 },
  { id: 'qld-4740-mackay', suburb: 'Mackay', postcode: '4740', state: 'QLD', lat: -21.1411, lng: 149.186 },
  { id: 'qld-4810-townsville', suburb: 'Townsville', postcode: '4810', state: 'QLD', lat: -19.259, lng: 146.8169 },
  { id: 'qld-4870-cairns', suburb: 'Cairns', postcode: '4870', state: 'QLD', lat: -16.9186, lng: 145.7781 },
  { id: 'qld-4825-mount-isa', suburb: 'Mount Isa', postcode: '4825', state: 'QLD', lat: -20.7256, lng: 139.4927 },

  // Western Australia
  { id: 'wa-6000-perth', suburb: 'Perth', postcode: '6000', state: 'WA', lat: -31.9505, lng: 115.8605 },
  { id: 'wa-6160-fremantle', suburb: 'Fremantle', postcode: '6160', state: 'WA', lat: -32.0569, lng: 115.7439 },
  { id: 'wa-6027-joondalup', suburb: 'Joondalup', postcode: '6027', state: 'WA', lat: -31.745, lng: 115.766 },
  { id: 'wa-6210-mandurah', suburb: 'Mandurah', postcode: '6210', state: 'WA', lat: -32.5269, lng: 115.7217 },
  { id: 'wa-6230-bunbury', suburb: 'Bunbury', postcode: '6230', state: 'WA', lat: -33.3256, lng: 115.6396 },
  { id: 'wa-6330-albany', suburb: 'Albany', postcode: '6330', state: 'WA', lat: -35.0269, lng: 117.8837 },
  { id: 'wa-6430-kalgoorlie', suburb: 'Kalgoorlie', postcode: '6430', state: 'WA', lat: -30.749, lng: 121.466 },
  { id: 'wa-6530-geraldton', suburb: 'Geraldton', postcode: '6530', state: 'WA', lat: -28.7744, lng: 114.6144 },
  { id: 'wa-6725-broome', suburb: 'Broome', postcode: '6725', state: 'WA', lat: -17.9614, lng: 122.2359 },
  { id: 'wa-6722-port-hedland', suburb: 'Port Hedland', postcode: '6722', state: 'WA', lat: -20.3122, lng: 118.6061 },

  // South Australia
  { id: 'sa-5000-adelaide', suburb: 'Adelaide', postcode: '5000', state: 'SA', lat: -34.9285, lng: 138.6007 },
  { id: 'sa-5045-glenelg', suburb: 'Glenelg', postcode: '5045', state: 'SA', lat: -34.9806, lng: 138.5153 },
  { id: 'sa-5108-salisbury', suburb: 'Salisbury', postcode: '5108', state: 'SA', lat: -34.7647, lng: 138.6422 },
  { id: 'sa-5251-mount-barker', suburb: 'Mount Barker', postcode: '5251', state: 'SA', lat: -35.0667, lng: 138.8667 },
  { id: 'sa-5290-mount-gambier', suburb: 'Mount Gambier', postcode: '5290', state: 'SA', lat: -37.8284, lng: 140.7807 },
  { id: 'sa-5606-port-lincoln', suburb: 'Port Lincoln', postcode: '5606', state: 'SA', lat: -34.726, lng: 135.874 },
  { id: 'sa-5700-port-augusta', suburb: 'Port Augusta', postcode: '5700', state: 'SA', lat: -32.4952, lng: 137.7628 },
  { id: 'sa-5723-coober-pedy', suburb: 'Coober Pedy', postcode: '5723', state: 'SA', lat: -29.0135, lng: 134.7544 },

  // Tasmania
  { id: 'tas-7000-hobart', suburb: 'Hobart', postcode: '7000', state: 'TAS', lat: -42.8821, lng: 147.3272 },
  { id: 'tas-7005-sandy-bay', suburb: 'Sandy Bay', postcode: '7005', state: 'TAS', lat: -42.901, lng: 147.334 },
  { id: 'tas-7250-launceston', suburb: 'Launceston', postcode: '7250', state: 'TAS', lat: -41.4332, lng: 147.1441 },
  { id: 'tas-7310-devonport', suburb: 'Devonport', postcode: '7310', state: 'TAS', lat: -41.1789, lng: 146.3464 },
  { id: 'tas-7320-burnie', suburb: 'Burnie', postcode: '7320', state: 'TAS', lat: -41.0528, lng: 145.9037 },

  // Australian Capital Territory
  { id: 'act-2600-canberra', suburb: 'Canberra', postcode: '2600', state: 'ACT', lat: -35.2809, lng: 149.13 },
  { id: 'act-2617-belconnen', suburb: 'Belconnen', postcode: '2617', state: 'ACT', lat: -35.2389, lng: 149.0672 },
  { id: 'act-2900-tuggeranong', suburb: 'Tuggeranong', postcode: '2900', state: 'ACT', lat: -35.4244, lng: 149.0888 },

  // Northern Territory
  { id: 'nt-0800-darwin', suburb: 'Darwin', postcode: '0800', state: 'NT', lat: -12.4634, lng: 130.8456 },
  { id: 'nt-0830-palmerston', suburb: 'Palmerston', postcode: '0830', state: 'NT', lat: -12.486, lng: 130.9833 },
  { id: 'nt-0870-alice-springs', suburb: 'Alice Springs', postcode: '0870', state: 'NT', lat: -23.698, lng: 133.8807 },
  { id: 'nt-0850-katherine', suburb: 'Katherine', postcode: '0850', state: 'NT', lat: -14.4652, lng: 132.2635 },
];

export type LocationTuple = readonly [string, string, string, AustralianState, number, number];

let activeLocations: AustralianLocation[] = [...AUSTRALIAN_LOCATIONS];
let locationById = new Map<string, AustralianLocation>(
  activeLocations.map((loc) => [loc.id, loc])
);
let fullLoadPromise: Promise<number> | null = null;
let fullLocationsLoaded = false;

export function registerLocations(locations: readonly AustralianLocation[]): number {
  const merged = new Map<string, AustralianLocation>(
    AUSTRALIAN_LOCATIONS.map((loc) => [loc.id, loc])
  );
  for (const loc of locations) {
    merged.set(loc.id, loc);
  }
  activeLocations = Array.from(merged.values());
  locationById = merged;
  fullLocationsLoaded = activeLocations.length > AUSTRALIAN_LOCATIONS.length;
  return activeLocations.length;
}

export function getAllLoadedLocations(): readonly AustralianLocation[] {
  return activeLocations;
}

export function getLocationById(id: string): AustralianLocation | undefined {
  return locationById.get(id);
}

export function isFullLocationsLoaded(): boolean {
  return fullLocationsLoaded;
}

export async function loadFullAustralianLocations(options?: {
  maxAttempts?: number;
  retryDelayMs?: number;
}): Promise<number> {
  if (fullLocationsLoaded) return activeLocations.length;
  if (fullLoadPromise) return fullLoadPromise;

  const maxAttempts = Math.max(1, options?.maxAttempts ?? 3);
  const retryDelayMs = Math.max(0, options?.retryDelayMs ?? 300);

  fullLoadPromise = (async () => {
    try {
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const res = await fetch('/data/au-locations.json');
          if (res.ok) {
            const tuples = (await res.json()) as LocationTuple[];
            if (Array.isArray(tuples)) {
              const parsed: AustralianLocation[] = tuples.map(
                ([id, suburb, postcode, state, lat, lng]) => ({
                  id,
                  suburb,
                  postcode,
                  state,
                  lat,
                  lng,
                })
              );
              return registerLocations(parsed);
            }
          }
        } catch {
          // Retry below if attempts remain
        }
        if (attempt < maxAttempts && retryDelayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs * attempt));
        }
      }
      return activeLocations.length;
    } finally {
      fullLoadPromise = null;
    }
  })();

  return fullLoadPromise;
}

export function searchLocations(query: string, stateFilter?: AustralianState | ''): AustralianLocation[] {
  const q = query.trim().toLowerCase();
  const pool = stateFilter
    ? activeLocations.filter((loc) => loc.state === stateFilter)
    : activeLocations;

  if (!q) {
    return pool.slice(0, 12);
  }

  const exactOrPrefix: AustralianLocation[] = [];
  const substring: AustralianLocation[] = [];

  for (const loc of pool) {
    const subLower = loc.suburb.toLowerCase();
    if (loc.postcode.startsWith(q) || subLower.startsWith(q)) {
      exactOrPrefix.push(loc);
    } else if (
      subLower.includes(q) ||
      `${subLower} ${loc.postcode}`.includes(q) ||
      `${subLower}, ${loc.state.toLowerCase()} ${loc.postcode}`.includes(q)
    ) {
      substring.push(loc);
    }
    if (exactOrPrefix.length >= 12) break;
  }

  return exactOrPrefix.length >= 12
    ? exactOrPrefix.slice(0, 12)
    : [...exactOrPrefix, ...substring].slice(0, 12);
}

export function resolveLocation(
  input: string,
  state?: AustralianState | ''
): { ok: true; location: AustralianLocation } | { ok: false; reason: string; matches?: AustralianLocation[] } {
  const raw = input.trim();
  if (!raw) {
    return { ok: false, reason: 'Please enter an Australian suburb or 4-digit postcode.' };
  }

  const normalized = raw.toLowerCase();
  // Match exact "Suburb, STATE POSTCODE", "Suburb (POSTCODE)", or "Suburb POSTCODE"
  const exactPool = activeLocations.filter((loc) => {
    if (state && loc.state !== state) return false;
    const label1 = `${loc.suburb.toLowerCase()}, ${loc.state.toLowerCase()} ${loc.postcode}`;
    const label2 = `${loc.suburb.toLowerCase()} ${loc.postcode}`;
    const label3 = `${loc.suburb.toLowerCase()} (${loc.postcode})`;
    return label1 === normalized || label2 === normalized || label3 === normalized;
  });
  if (exactPool.length === 1) {
    return { ok: true, location: exactPool[0] };
  }

  const byPostcode = activeLocations.filter(
    (loc) => loc.postcode === raw && (!state || loc.state === state)
  );
  if (byPostcode.length >= 1) {
    return { ok: true, location: byPostcode[0] };
  }

  const bySuburb = activeLocations.filter(
    (loc) => loc.suburb.toLowerCase() === normalized && (!state || loc.state === state)
  );
  if (bySuburb.length === 1) {
    return { ok: true, location: bySuburb[0] };
  }
  if (bySuburb.length > 1) {
    return {
      ok: false,
      reason: 'Multiple Australian localities match that name. Please select a state or territory.',
      matches: bySuburb,
    };
  }

  // Partial fallback if unambiguous
  const partial = searchLocations(raw, state);
  if (partial.length === 1) {
    return { ok: true, location: partial[0] };
  }

  return {
    ok: false,
    reason:
      'Please select a valid Australian suburb or postcode from the list (e.g. Bondi Beach 2026, Melbourne 3000, Perth 6000, Hobart 7000).',
  };
}
