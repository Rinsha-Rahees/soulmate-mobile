// Safety API — block and report. Both tables + their RLS policies were
// scaffolded in schema.sql back in Phase 1 (the profiles_select_discoverable
// policy already excludes either side of a block from discovery), so this
// layer is just the insert calls.
import { ApiResponse } from '@/types';
import { supabase } from './supabase';

export type ReportReason =
  | 'Fake profile'
  | 'Inappropriate photos'
  | 'Harassment or abuse'
  | 'Spam or scam'
  | 'Underage'
  | 'Something else';

export const REPORT_REASONS: ReportReason[] = [
  'Fake profile',
  'Inappropriate photos',
  'Harassment or abuse',
  'Spam or scam',
  'Underage',
  'Something else',
];

/** Block a user — hides them from each other in discovery immediately (RLS), going forward. */
export const blockUser = async (blockerId: string, blockedId: string): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase.from('blocks').insert({ blocker_id: blockerId, blocked_id: blockedId });
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Report a user with a reason. Reports have no read policy — admin/service-role review only. */
export const reportUser = async (
  reporterId: string,
  reportedId: string,
  reason: ReportReason
): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase.from('reports').insert({ reporter_id: reporterId, reported_id: reportedId, reason });
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const safetyApi = { blockUser, reportUser };

export default safetyApi;
