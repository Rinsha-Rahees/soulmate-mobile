// Likes API — "people who liked you" for the Likes tab. There's no `likes`
// table: a like is just a `swipes` row with action='like' aimed at the
// current user. A person drops off this list the instant the current user
// responds (like -> the try_create_match trigger turns it into a Match,
// pass -> they're dismissed), so "pending likes" = swipes in, minus swipes
// already sent back out.
import { ApiResponse, LikeReceived } from '@/types';
import { supabase } from './supabase';
import { getProfilePhotoUrls } from '@/services/profilePhotoUrls';

export const getLikesReceived = async (userId: string): Promise<ApiResponse<LikeReceived[]>> => {
  try {
    const { data: myResponses, error: responsesError } = await supabase
      .from('swipes')
      .select('swiped_id')
      .eq('swiper_id', userId);

    if (responsesError) return { data: null, error: responsesError.message, success: false };
    const respondedIds = new Set((myResponses || []).map((r) => r.swiped_id));

    const { data: incoming, error } = await supabase
      .from('swipes')
      .select('id, swiper_id, compliment_note, created_at')
      .eq('swiped_id', userId)
      .eq('action', 'like')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, success: false };

    const pending = (incoming || []).filter((r) => !respondedIds.has(r.swiper_id));
    if (pending.length === 0) return { data: [], error: null, success: true };

    const swiperIds = pending.map((r) => r.swiper_id);
    const { data: profiles, error: profilesError } = await supabase
      .from('discoverable_profiles')
      .select('user_id, name, age, belief, verified, profile_photos')
      .in('user_id', swiperIds);

    if (profilesError) return { data: null, error: profilesError.message, success: false };
    const byUserId = new Map((profiles || []).map((p: any) => [p.user_id, p]));
    const mainPhotos = new Map((profiles || []).map((p: any) => [
      p.user_id,
      (p.profile_photos || []).sort((a: any, b: any) => a.position - b.position)[0]?.path as string | undefined,
    ]));
    const photoUrls = await getProfilePhotoUrls([...mainPhotos.values()].filter((path): path is string => !!path));

    const likes: LikeReceived[] = pending
      .map((r) => {
        const p = byUserId.get(r.swiper_id);
        if (!p) return null;
        const mainPhoto = mainPhotos.get(r.swiper_id);
        const photoUrl = mainPhoto ? photoUrls.get(mainPhoto) || null : null;
        return {
          swipeId: r.id,
          userId: r.swiper_id,
          name: p.name,
          age: p.age,
          belief: p.belief,
          photoUrl,
          verified: p.verified,
          note: r.compliment_note,
          createdAt: r.created_at,
        };
      })
      .filter((l): l is LikeReceived => l !== null);

    return { data: likes, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const likesApi = { getLikesReceived };

export default likesApi;
