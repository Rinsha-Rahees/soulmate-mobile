import { supabase } from '@/api/supabase';

// Private profile photos can be displayed by a permitted viewer for a limited
// time. Batch signing avoids a separate network request for every feed card.
const PHOTO_URL_TTL_SECONDS = 6 * 60 * 60;

export async function getProfilePhotoUrls(paths: string[]): Promise<Map<string, string>> {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (!uniquePaths.length) return new Map();
  const { data, error } = await supabase.storage
    .from('profile-photos')
    .createSignedUrls(uniquePaths, PHOTO_URL_TTL_SECONDS);
  if (error) throw error;

  const urls = new Map<string, string>();
  for (const photo of data || []) {
    if (photo.path && photo.signedUrl) urls.set(photo.path, photo.signedUrl);
  }
  return urls;
}
