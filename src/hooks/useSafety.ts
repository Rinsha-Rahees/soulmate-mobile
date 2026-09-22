// useSafety — block/report mutations, plus the "unmatch" this pulls in from
// useMatches when blocking someone you're currently matched/chatting with
// (blocking alone only affects future discovery — it doesn't by itself end
// an existing match, so BlockReportSheet triggers both).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { blockUser, reportUser, ReportReason } from '@/api/safety.api';

export const useBlockUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ blockerId, blockedId }: { blockerId: string; blockedId: string }) => blockUser(blockerId, blockedId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discoveryProfiles'] });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      queryClient.invalidateQueries({ queryKey: ['newMatches'] });
      queryClient.invalidateQueries({ queryKey: ['conversationThreads'] });
    },
  });
};

export const useReportUser = () => {
  return useMutation({
    mutationFn: ({ reporterId, reportedId, reason }: { reporterId: string; reportedId: string; reason: ReportReason }) =>
      reportUser(reporterId, reportedId, reason),
  });
};

export default useBlockUser;
