// reference.api — the option lists behind the Country / City / Mother tongue /
// Languages pickers. They live in Supabase (ref_countries, ref_cities,
// ref_languages — seeded by scripts/seed-reference-data.mjs) instead of being
// hardcoded; profiles still store the chosen value as plain text.
import { supabase } from './supabase';
import { ApiResponse, RefCountry, RefCity, RefLanguage } from '@/types';

const NOT_SEEDED_HINT =
  "The place and language lists aren't set up in Supabase yet. Run supabase/reference_data.sql, then scripts/seed-reference-data.mjs.";

const friendlyError = (message: string): string =>
  /does not exist|schema cache|Could not find the function/i.test(message) ? NOT_SEEDED_HINT : message;

/** All ~250 countries (fits in one PostgREST page, which caps at 1000 rows). */
export const getCountries = async (): Promise<ApiResponse<RefCountry[]>> => {
  try {
    const { data, error } = await supabase
      .from('ref_countries')
      .select('iso2, name, phone_code, flag')
      .order('name')
      .range(0, 999);
    if (error) return { data: null, error: friendlyError(error.message), success: false };
    if (!data || data.length === 0) return { data: null, error: NOT_SEEDED_HINT, success: false };
    return {
      data: data.map((r: any) => ({ iso2: r.iso2, name: r.name, phoneCode: r.phone_code, flag: r.flag })),
      error: null,
      success: true,
    };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Typeahead over ~148k cities. `countryIso2` null searches every country. */
export const searchCities = async (
  countryIso2: string | null,
  query: string,
  limit: number = 30
): Promise<ApiResponse<RefCity[]>> => {
  try {
    const { data, error } = await supabase.rpc('search_cities', {
      p_country: countryIso2,
      p_query: query.trim(),
      p_limit: limit,
    });
    if (error) return { data: null, error: friendlyError(error.message), success: false };
    return {
      data: (data || []).map((r: any) => ({
        name: r.name,
        stateName: r.state_name,
        countryIso2: r.country_iso2,
        countryName: r.country_name,
      })),
      error: null,
      success: true,
    };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Typeahead over ~7k languages. An empty query returns the curated popular list. */
export const searchLanguages = async (query: string, limit: number = 30): Promise<ApiResponse<RefLanguage[]>> => {
  try {
    const { data, error } = await supabase.rpc('search_languages', { p_query: query.trim(), p_limit: limit });
    if (error) return { data: null, error: friendlyError(error.message), success: false };
    if (!query.trim() && (!data || data.length === 0)) return { data: null, error: NOT_SEEDED_HINT, success: false };
    return {
      data: (data || []).map((r: any) => ({ code: r.code, name: r.name, isCommon: r.is_common })),
      error: null,
      success: true,
    };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const referenceApi = { getCountries, searchCities, searchLanguages };
export default referenceApi;
