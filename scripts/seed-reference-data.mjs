// Seeds ref_countries / ref_cities / ref_languages from open datasets:
//   country-state-city  (countries, ~148k cities with state + lat/long)
//   iso-639-3           (living individual languages + major macrolanguages)
//
// One-time setup (after running supabase/reference_data.sql):
//   cd scripts
//   npm install
//   set SUPABASE_URL=https://<project>.supabase.co            (PowerShell: $env:SUPABASE_URL="...")
//   set SUPABASE_SERVICE_ROLE_KEY=<service_role key>          (Settings → API; NEVER put this in the app or .env)
//   node seed-reference-data.mjs
//
// Add --dry-run to just print the counts without touching the database.
// Re-running is safe: every row is upserted on its natural key.
import { createClient } from '@supabase/supabase-js';
import { Country, City, State } from 'country-state-city';
import { iso6393 } from 'iso-639-3';

const DRY_RUN = process.argv.includes('--dry-run');
const BATCH = 1000;

// ---------------------------------------------------------------- countries
const countries = Country.getAllCountries().map((c) => ({
  iso2: c.isoCode,
  name: c.name,
  phone_code: c.phonecode ? `+${String(c.phonecode).replace(/^\+/, '')}` : null,
  flag: c.flag || null,
}));

// ------------------------------------------------------------------- cities
const stateNames = new Map(State.getAllStates().map((s) => [`${s.countryCode}:${s.isoCode}`, s.name]));
const countryCodes = new Set(countries.map((c) => c.iso2));
const cityMap = new Map();
for (const c of City.getAllCities()) {
  if (!countryCodes.has(c.countryCode)) continue;
  const stateCode = c.stateCode || '';
  const key = `${c.countryCode}|${stateCode}|${c.name}`;
  if (cityMap.has(key)) continue; // (country, state, name) is the table's unique key
  cityMap.set(key, {
    country_iso2: c.countryCode,
    state_code: stateCode,
    state_name: stateNames.get(`${c.countryCode}:${stateCode}`) || null,
    name: c.name,
    latitude: c.latitude ? Number(c.latitude) : null,
    longitude: c.longitude ? Number(c.longitude) : null,
  });
}
const cities = [...cityMap.values()];

// ---------------------------------------------------------------- languages
// "Oriya (macrolanguage)" → "Odia"; "Panjabi" → "Punjabi"; drop "(...)" suffixes.
const NAME_OVERRIDES = new Map([
  ['Oriya', 'Odia'],
  ['Panjabi', 'Punjabi'],
  ['Pushto', 'Pashto'],
  ['Modern Greek', 'Greek'],
]);
const cleanName = (raw) => {
  const base = raw.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  return NAME_OVERRIDES.get(base) || base;
};
// Curated "shown first" order (before anything is typed). Indian languages
// lead since that's the launch market; the rest follow by global reach.
const POPULAR = [
  'English', 'Hindi', 'Malayalam', 'Tamil', 'Telugu', 'Kannada', 'Marathi', 'Bengali', 'Gujarati',
  'Punjabi', 'Urdu', 'Odia', 'Assamese', 'Konkani', 'Tulu', 'Nepali', 'Sindhi', 'Kashmiri',
  'Spanish', 'French', 'Arabic', 'Chinese', 'Portuguese', 'Russian', 'German', 'Japanese', 'Korean',
  'Italian', 'Turkish', 'Indonesian', 'Dutch', 'Sinhala', 'Swedish', 'Norwegian', 'Danish',
];
const popularity = new Map(POPULAR.map((n, i) => [n, i + 1]));
const langMap = new Map();
for (const l of iso6393) {
  const common = !!l.iso6391; // has a 2-letter code → a widely used language
  const keep = (l.type === 'living' && l.scope === 'individual') || (common && l.scope === 'macrolanguage');
  if (!keep) continue;
  const name = cleanName(l.name);
  const existing = langMap.get(name);
  // Same display name from two codes: keep the common one.
  if (existing && (existing.is_common || !common)) continue;
  langMap.set(name, { code: l.iso6393, name, is_common: common, popularity: popularity.get(name) ?? null });
}
const languages = [...langMap.values()];

console.log(`countries: ${countries.length}`);
console.log(`cities:    ${cities.length}`);
console.log(`languages: ${languages.length} (${languages.filter((l) => l.is_common).length} common)`);
const missingPopular = POPULAR.filter((n) => !langMap.has(n));
if (missingPopular.length) console.warn(`note: popular languages not found in dataset: ${missingPopular.join(', ')}`);

if (DRY_RUN) {
  console.log('--dry-run: nothing written.');
  process.exit(0);
}

const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first (see the header of this file).');
  process.exit(1);
}
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function upsertAll(table, rows, onConflict) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) {
      console.error(`\n${table}: batch starting at ${i} failed → ${error.message}`);
      if (/does not exist|schema cache/i.test(error.message)) {
        console.error('Did you run supabase/reference_data.sql in the SQL editor first?');
      }
      process.exit(1);
    }
    process.stdout.write(`\r${table}: ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
  }
  process.stdout.write('\n');
}

await upsertAll('ref_countries', countries, 'iso2');
await upsertAll('ref_cities', cities, 'country_iso2,state_code,name');
await upsertAll('ref_languages', languages, 'code');
console.log('Done.');
