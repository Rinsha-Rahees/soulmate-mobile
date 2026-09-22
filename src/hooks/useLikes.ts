// useLikesReceived — data for the Likes tab (people who liked the current
// user and haven't been responded to yet).
import { useQuery } from '@tanstack/react-query';
import { getLikesReceived } from '@/api/likes.api';
import { LikeReceived } from '@/types';

export const useLikesReceived = (userId: string | undefined) => {
  const query = useQuery({
    queryKey: ['likesReceived', userId],
    queryFn: () => getLikesReceived(userId as string),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });

  const likes: LikeReceived[] = query.data?.success ? query.data.data || [] : [];

  return { likes, isLoading: query.isLoading, refetch: query.refetch };
};

export default useLikesReceived;
