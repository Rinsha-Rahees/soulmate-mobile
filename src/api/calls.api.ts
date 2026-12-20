// Calls API — thin Supabase layer for in-app voice calls. A call is a row in
// `calls` (lifecycle + WebRTC offer/answer) plus ICE candidates in
// `call_signals`; see supabase/calls.sql. Everything here returns the
// project's usual ApiResponse so callers can surface real errors.
import { ApiResponse } from '@/types';
import { supabase } from './supabase';

export type CallStatus = 'ringing' | 'accepted' | 'declined' | 'missed' | 'ended';

export interface SessionDescription {
  type: 'offer' | 'answer' | 'pranswer' | 'rollback';
  sdp: string;
}

export interface CallRow {
  id: string;
  conversationId: string;
  callerId: string;
  calleeId: string;
  status: CallStatus;
  offer: SessionDescription | null;
  answer: SessionDescription | null;
  createdAt: string;
}

export interface CallSignalRow {
  id: number;
  callId: string;
  senderId: string;
  payload: any;
}

export const mapCallRow = (row: any): CallRow => ({
  id: row.id,
  conversationId: row.conversation_id,
  callerId: row.caller_id,
  calleeId: row.callee_id,
  status: row.status,
  offer: row.offer ?? null,
  answer: row.answer ?? null,
  createdAt: row.created_at,
});

export const mapSignalRow = (row: any): CallSignalRow => ({
  id: row.id,
  callId: row.call_id,
  senderId: row.sender_id,
  payload: row.payload,
});

const fail = <T>(err: unknown): ApiResponse<T> => ({
  data: null,
  error: err instanceof Error ? err.message : 'Unknown error',
  success: false,
});

export const createCall = async (params: {
  conversationId: string;
  callerId: string;
  calleeId: string;
  offer: SessionDescription;
}): Promise<ApiResponse<CallRow>> => {
  try {
    const { data, error } = await supabase
      .from('calls')
      .insert({
        conversation_id: params.conversationId,
        caller_id: params.callerId,
        callee_id: params.calleeId,
        status: 'ringing',
        offer: params.offer,
      })
      .select('*')
      .single();
    if (error) return { data: null, error: error.message, success: false };
    return { data: mapCallRow(data), error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

/**
 * Moves a call to a new status, but only from one of `fromStatuses` — so a
 * late "decline" can't overwrite a call the caller already cancelled, and
 * two quick taps can't race. Resolves to the updated row, or null when the
 * call had already moved on (not an error).
 */
export const transitionCall = async (
  callId: string,
  to: CallStatus,
  fromStatuses: CallStatus[],
  extra: Record<string, unknown> = {}
): Promise<ApiResponse<CallRow | null>> => {
  try {
    const patch: Record<string, unknown> = { status: to, ...extra };
    if (to === 'accepted') patch.answered_at = new Date().toISOString();
    if (to === 'declined' || to === 'missed' || to === 'ended') patch.ended_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('calls')
      .update(patch)
      .eq('id', callId)
      .in('status', fromStatuses)
      .select('*');
    if (error) return { data: null, error: error.message, success: false };
    return { data: data && data.length > 0 ? mapCallRow(data[0]) : null, error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

export const getCall = async (callId: string): Promise<ApiResponse<CallRow | null>> => {
  try {
    const { data, error } = await supabase.from('calls').select('*').eq('id', callId).maybeSingle();
    if (error) return { data: null, error: error.message, success: false };
    return { data: data ? mapCallRow(data) : null, error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

/** Calls still ringing for this user that started within `withinMs`. */
export const getRingingCallsFor = async (userId: string, withinMs: number): Promise<ApiResponse<CallRow[]>> => {
  try {
    const since = new Date(Date.now() - withinMs).toISOString();
    const { data, error } = await supabase
      .from('calls')
      .select('*')
      .eq('callee_id', userId)
      .eq('status', 'ringing')
      .gte('created_at', since)
      .order('created_at', { ascending: false });
    if (error) return { data: null, error: error.message, success: false };
    return { data: (data || []).map(mapCallRow), error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

export const sendSignal = async (callId: string, senderId: string, payload: unknown): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase.from('call_signals').insert({ call_id: callId, sender_id: senderId, payload });
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

export const getSignals = async (callId: string): Promise<ApiResponse<CallSignalRow[]>> => {
  try {
    const { data, error } = await supabase
      .from('call_signals')
      .select('*')
      .eq('call_id', callId)
      .order('id', { ascending: true });
    if (error) return { data: null, error: error.message, success: false };
    return { data: (data || []).map(mapSignalRow), error: null, success: true };
  } catch (err) {
    return fail(err);
  }
};

export const callsApi = { createCall, transitionCall, getCall, getRingingCallsFor, sendSignal, getSignals };
export default callsApi;
