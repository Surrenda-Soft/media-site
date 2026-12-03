export const PROFANITY_ERROR_MESSAGE =
  'Please keep your message respectful and free of profanity, hate speech, threats, or inappropriate content.';

const ALLOWLIST = new Set([
  'dickson',
  'cockatoo',
  'cocktail',
  'scunthorpe',
  'compassion',
  'compassionate',
  'passion',
  'passionate',
  'classic',
  'class',
  'pass',
  'assist',
  'assistance',
  'tithe',
  'tithing',
  'hello',
  'shell',
  'grape',
  'grapes',
  'therapist',
  'basement',
  'document',
  'analysis',
  'analyst',
  'analytics',
  'canal',
  'banal',
  'final',
  'arsenal',
  'rehearsal',
  'parse',
  'coarse',
  'hoarse',
  'grass',
  'glass',
  'mass',
  'brass',
  'embassy',
  'bless',
  'blessed',
  'tragedy',
  'remembrance',
]);

// Curated 6-category safety roots: swearing, sexualised content, slurs/discrimination, and violence/abuse
const PROFANITY_ROOTS = [
  // Swearing & profanity (English + Australian)
  'fuck',
  'shit',
  'cunt',
  'bitch',
  'bastard',
  'asshole',
  'arsehole',
  'arse',
  'dickhead',
  'dick',
  'cock',
  'pussy',
  'whore',
  'slut',
  'wanker',
  'tosser',
  'prick',
  'twat',
  'bullshit',
  'motherfucker',
  'fucker',
  'bollocks',
  'bugger',
  'piss',
  'shithead',
  'jackass',
  'dumbass',
  'dipshit',
  'douchebag',
  'bellend',
  'skank',
  'scumbag',

  // Sexualised / explicit content
  'porn',
  'porno',
  'pornography',
  'hentai',
  'dildo',
  'vibrator',
  'blowjob',
  'handjob',
  'rimjob',
  'cumshot',
  'ejaculate',
  'masturbate',
  'orgasm',
  'horny',
  'nude',
  'nudes',
  'boobs',
  'titties',
  'penis',
  'vagina',
  'genitals',
  'anal',
  'incest',
  'bestiality',
  'pedophile',
  'paedophile',
  'pedo',
  'paedo',
  'rapist',
  'molest',
  'molester',
  'molestation',
  'fetish',
  'bdsm',
  'onlyfans',
  'milf',
  'gangbang',
  'threesome',
  'creampie',
  'bukkake',
  'jizz',
  'semen',
  'erection',
  'clitoris',
  'testicles',
  'scrotum',
  'foreskin',
  'fellatio',
  'cunnilingus',
  'sodomy',
  'prostitute',
  'hooker',

  // Racial, religious, homophobic, ableist & discriminatory slurs
  'nigger',
  'nigga',
  'chink',
  'gook',
  'spic',
  'wetback',
  'kike',
  'yid',
  'raghead',
  'towelhead',
  'cameljockey',
  'paki',
  'wog',
  'abo',
  'boong',
  'coon',
  'darkie',
  'jap',
  'kraut',
  'zipperhead',
  'faggot',
  'fag',
  'dyke',
  'tranny',
  'shemale',
  'retard',
  'retarded',
  'spastic',
  'mongoloid',
  'nazi',
  'neonazi',
  'hitler',
  'swastika',
  'kkk',
  'jihadist',

  // Severe violence, self-harm & abuse
  'rape',
  'raped',
  'raping',
  'behead',
  'beheading',
  'decapitate',
  'strangle',
  'slaughter',
  'massacre',
  'genocide',
  'lynch',
  'lynching',
  'torture',
  'bomber',
  'bombing',
  'suicide',
  'kys',
  'subhuman',
  'vermin',
  'terrorist',
];

const SUFFIX_RE = '(?:s|es|ed|ing|er|ers|y)?';
const ROOT_PATTERN = new RegExp(`\\b(?:${PROFANITY_ROOTS.join('|')})${SUFFIX_RE}\\b`, 'i');

const BLOCKED_PHRASES = [
  // Violence & threats
  /\b(?:kill|murder|hang|shoot|stab)\s+yourself\b/i,
  /\b(?:go\s+die|drop\s+dead|hope\s+you\s+die)\b/i,
  /\bi\s+(?:will|am\s+going\s+to|gonna)\s+(?:kill|murder|shoot|stab|bomb|attack|hurt|burn)\s+(?:you|them|him|her|everyone|all|the)\b/i,
  /\bdeath\s+to\s+(?:all|the|you|them|jews|muslims|christians|immigrants|australians)\b/i,
  /\b(?:blow\s+up|burn\s+down|shoot\s+up|bomb\s+the)\b/i,

  // Hate speech & discrimination
  /\b(?:white\s+power|white\s+supremacy|heil\s+hitler|sieg\s+heil)\b/i,
  /\b(?:gas\s+the|deport\s+all)\b/i,
  /\bgo\s+back\s+to\s+(?:where\s+you\s+came\s+from|your\s+(?:own\s+)?country)\b/i,
  /\b(?:i|we)\s+hate\s+(?:jews|muslims|christians|blacks|whites|asians|immigrants|gays|women|men)\b/i,

  // Sexualised phrases
  /\b(?:suck|eat|lick)\s+my\b/i,
  /\bsend\s+nudes\b/i,
  /\bhave\s+sex\s+with\b/i,
];

const MASKED_PATTERNS = [
  /\bf[*@#_.-]{1,3}c?k[a-z]*\b/i,
  /\bs[h*@#_.-]{1,3}[i*@#_.-]?t[a-z]*\b/i,
  /\bb[*@#_.-]{1,2}t?ch[a-z]*\b/i,
  /\bc[*@#_.-]{1,2}n?t(?:s)?\b/i,
  /\ba[*@#_.-]{1,2}s+h[o0]le?s?\b/i,
];

const LEET_MAP: Record<string, string> = {
  '@': 'a',
  '4': 'a',
  '3': 'e',
  '1': 'i',
  '!': 'i',
  '0': 'o',
  $: 's',
  '5': 's',
  '7': 't',
};

function normalizeBase(input: string): string {
  return input
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function decodeLeet(token: string): string {
  return token
    .split('')
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join('');
}

function checkToken(token: string): boolean {
  const cleanAlpha = token.replace(/[^a-z]/g, '');
  if (!cleanAlpha) return false;
  if (ALLOWLIST.has(cleanAlpha)) return false;
  if (ROOT_PATTERN.test(cleanAlpha)) return true;

  const collapsed3 = cleanAlpha.replace(/(.)\1{2,}/g, '$1');
  if (!ALLOWLIST.has(collapsed3) && ROOT_PATTERN.test(collapsed3)) return true;

  const collapsedAll = cleanAlpha.replace(/(.)\1+/g, '$1');
  if (!ALLOWLIST.has(collapsedAll) && ROOT_PATTERN.test(collapsedAll)) return true;

  return false;
}

export function containsProfanity(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false;
  const normalized = normalizeBase(text).trim();
  if (!normalized) return false;

  // 1. Check blocked multi-word phrases (violence, threats, hate speech, sexualised)
  if (BLOCKED_PHRASES.some((re) => re.test(normalized))) {
    return true;
  }

  // 2. Check masked patterns like f*ck, sh*t, b*tch, c*nt
  if (MASKED_PATTERNS.some((re) => re.test(normalized))) {
    return true;
  }

  // 3. Check standard tokens and leetspeak-decoded tokens
  const rawTokens = normalized.split(/[\s,.;:!?()[\]{}"/\\|<>+=~`]+/).filter(Boolean);
  for (const raw of rawTokens) {
    if (checkToken(raw)) return true;

    const decoded = decodeLeet(raw);
    if (decoded !== raw && checkToken(decoded)) return true;

    const compacted = decodeLeet(raw.replace(/[-_.']/g, ''));
    if (compacted !== decoded && checkToken(compacted)) return true;
  }

  // 4. Check spaced-out single-character runs (e.g. "f u c k", "s.h.i.t", "c-u-n-t")
  const spacedRuns = normalized.match(/\b[a-z0-9@!$](?:[\s._-]+[a-z0-9@!$]){2,}\b/g);
  if (spacedRuns) {
    for (const run of spacedRuns) {
      const joined = decodeLeet(run.replace(/[\s._-]+/g, ''));
      if (checkToken(joined)) return true;
    }
  }

  return false;
}

export function findProfanityInFields(fields: Array<string | undefined | null>): boolean {
  return fields.some((field) => containsProfanity(field));
}
