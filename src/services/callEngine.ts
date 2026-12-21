// callEngine — the WebRTC side of in-app voice calls.
//
// How a call works (no third-party calling service involved):
//   1. Caller creates a peer connection + microphone track and an SDP offer,
//      and inserts a `calls` row (status 'ringing') carrying that offer.
//   2. The callee's phone — listening to `calls` through Supabase Realtime —
//      sees the INSERT and shows the incoming-call screen.
//   3. On Accept the callee builds the SDP answer and flips the row to
//      'accepted' with the answer; the caller applies it.
//   4. Both sides exchange ICE candidates through the `call_signals` table
//      (a table, not a broadcast, so a candidate sent before the other side
//      is listening is still picked up by `syncSignals`).
//   5. Once ICE connects, audio flows peer-to-peer. Hang up / decline /
//      no-answer are just status changes on the row; both phones react.
//
// Only one call at a time per device. UI state lives in useCallStore; the
// non-serialisable WebRTC objects stay here.
import { AppState, AppStateStatus, PermissionsAndroid, Platform } from 'react-native';
import {
  mediaDevices,
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
} from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import { supabase } from '@/api/supabase';
import {
  CallRow,
  CallSignalRow,
  SessionDescription,
  createCall,
  getCall,
  getRingingCallsFor,
  getSignals,
  mapCallRow,
  mapSignalRow,
  sendSignal,
  transitionCall,
} from '@/api/calls.api';
import { getProfileSummaries } from '@/api/profiles.api';
import { CallPeer, useCallStore } from '@/store/callStore';

const RING_TIMEOUT_MS = 45_000;
/** A 'ringing' row older than this is considered stale (e.g. caller's phone died). */
const RING_WINDOW_MS = 50_000;
const DISCONNECT_GRACE_MS = 10_000;
const ENDED_MESSAGE_MS = 2_200;

function buildIceServers() {
  const servers: any[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  // STUN alone connects most calls, but not across strict/symmetric NATs
  // (common on mobile data). A TURN relay fixes that; set these in your EAS
  // environment (EXPO_PUBLIC_TURN_URL may be a comma-separated list).
  const turnUrl = process.env.EXPO_PUBLIC_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(',').map((u) => u.trim()).filter(Boolean),
      username: process.env.EXPO_PUBLIC_TURN_USERNAME,
      credential: process.env.EXPO_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}

// ---- module state ----------------------------------------------------------
let selfId: string | null = null;
let role: 'caller' | 'callee' | null = null;
let currentCallId: string | null = null;
let incomingRow: CallRow | null = null;
/** Bumped on every new call and every teardown; async steps compare to bail out when stale. */
let session = 0;

let pc: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;
let remoteDescSet = false;
let pendingLocalCandidates: any[] = [];
let pendingRemoteCandidates: any[] = [];
const seenSignalIds = new Set<number>();

let ringTimer: ReturnType<typeof setTimeout> | null = null;
let disconnectTimer: ReturnType<typeof setTimeout> | null = null;
let endedTimer: ReturnType<typeof setTimeout> | null = null;

const store = () => useCallStore.getState();

/** Sound/routing helpers are cosmetic — a failure there must not kill the call, but is logged. */
function audio(fn: () => void, what: string) {
  try {
    fn();
  } catch (err) {
    console.warn(`[call] ${what} failed`, err);
  }
}

function clearTimers() {
  if (ringTimer) clearTimeout(ringTimer);
  if (disconnectTimer) clearTimeout(disconnectTimer);
  ringTimer = null;
  disconnectTimer = null;
}

function releaseMedia() {
  const connection = pc;
  const stream = localStream;
  pc = null;
  localStream = null;
  remoteDescSet = false;
  pendingLocalCandidates = [];
  pendingRemoteCandidates = [];
  seenSignalIds.clear();
  try {
    stream?.getTracks().forEach((t) => t.stop());
  } catch (err) {
    console.warn('[call] stopping tracks failed', err);
  }
  try {
    connection?.close();
  } catch (err) {
    console.warn('[call] closing peer connection failed', err);
  }
  audio(() => {
    InCallManager.stopRingtone();
    InCallManager.stopRingback();
    InCallManager.stop();
  }, 'audio stop');
}

/**
 * Ends all local call resources and shows a short message ("Call ended",
 * "No answer", an error…) before returning the UI to idle. Safe to call twice.
 */
function teardown(message: string | null, isError = false) {
  session += 1;
  clearTimers();
  releaseMedia();
  currentCallId = null;
  incomingRow = null;
  role = null;
  if (endedTimer) clearTimeout(endedTimer);

  if (!message) {
    store().reset();
    return;
  }
  store().set({
    phase: 'ended',
    callId: null,
    connectedAt: null,
    muted: false,
    speakerOn: false,
    endedMessage: message,
    endedIsError: isError,
  });
  const mySession = session;
  endedTimer = setTimeout(() => {
    if (session === mySession) store().reset();
  }, isError ? ENDED_MESSAGE_MS * 2 : ENDED_MESSAGE_MS);
}

function describeError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

async function ensureMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true; // iOS prompts on getUserMedia
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Microphone access',
    message: 'Godless Duo needs your microphone so your match can hear you on voice calls.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

async function prepareConnection(): Promise<void> {
  const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
  localStream = stream as MediaStream;

  const connection = new RTCPeerConnection({ iceServers: buildIceServers() });
  pc = connection;
  const events = connection as any;

  stream.getTracks().forEach((track: any) => connection.addTrack(track, stream));

  events.addEventListener('icecandidate', (e: any) => {
    if (!e.candidate) return;
    const candidate = typeof e.candidate.toJSON === 'function' ? e.candidate.toJSON() : e.candidate;
    if (currentCallId && selfId) {
      sendSignal(currentCallId, selfId, { type: 'candidate', candidate }).then((res) => {
        if (!res.success) console.warn('[call] could not send ICE candidate:', res.error);
      });
    } else {
      pendingLocalCandidates.push(candidate);
    }
  });

  events.addEventListener('iceconnectionstatechange', () => {
    if (pc !== connection) return;
    const state = connection.iceConnectionState;
    if (state === 'connected' || state === 'completed') {
      if (disconnectTimer) clearTimeout(disconnectTimer);
      disconnectTimer = null;
      if (store().phase !== 'active') {
        audio(() => InCallManager.stopRingback(), 'stop ringback');
        store().set({ phase: 'active', connectedAt: Date.now() });
      }
    } else if (state === 'failed') {
      void failCall(
        'Could not connect the call. Your network may be blocking direct audio — a TURN server may be required.',
      );
    } else if (state === 'disconnected') {
      if (!disconnectTimer) {
        disconnectTimer = setTimeout(() => {
          void failCall('Connection lost');
        }, DISCONNECT_GRACE_MS);
      }
    }
  });
}

function flushLocalCandidates() {
  if (!currentCallId || !selfId) return;
  const callId = currentCallId;
  const sender = selfId;
  const queued = pendingLocalCandidates;
  pendingLocalCandidates = [];
  queued.forEach((candidate) => {
    sendSignal(callId, sender, { type: 'candidate', candidate }).then((res) => {
      if (!res.success) console.warn('[call] could not send ICE candidate:', res.error);
    });
  });
}

async function addRemoteCandidate(candidate: any) {
  if (!pc) return;
  try {
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (err) {
    console.warn('[call] addIceCandidate failed', err);
  }
}

async function applyRemoteDescription(desc: SessionDescription) {
  if (!pc) throw new Error('No active connection');
  await pc.setRemoteDescription(new RTCSessionDescription(desc as any));
  remoteDescSet = true;
  const queued = pendingRemoteCandidates;
  pendingRemoteCandidates = [];
  for (const c of queued) await addRemoteCandidate(c);
}

function handleSignal(sig: CallSignalRow) {
  if (sig.callId !== currentCallId || sig.senderId === selfId) return;
  if (seenSignalIds.has(sig.id)) return;
  seenSignalIds.add(sig.id);
  if (sig.payload?.type !== 'candidate' || !sig.payload.candidate) return;
  if (remoteDescSet) void addRemoteCandidate(sig.payload.candidate);
  else pendingRemoteCandidates.push(sig.payload.candidate);
}

/** Pulls candidates that were sent before we were listening. */
async function syncSignals() {
  if (!currentCallId) return;
  const mySession = session;
  const res = await getSignals(currentCallId);
  if (session !== mySession) return;
  if (!res.success) {
    console.warn('[call] could not load call signals:', res.error);
    return;
  }
  (res.data || []).forEach(handleSignal);
}

async function failCall(message: string) {
  const callId = currentCallId;
  const phase = store().phase;
  teardown(message, true);
  if (callId) {
    const from = phase === 'outgoing' ? (['ringing'] as const) : (['ringing', 'accepted'] as const);
    const res = await transitionCall(callId, phase === 'outgoing' ? 'missed' : 'ended', [...from]);
    if (!res.success) console.warn('[call] could not close failed call:', res.error);
  }
}

// ---- public actions --------------------------------------------------------

export async function startCall(params: { conversationId: string; calleeId: string; peer: CallPeer }) {
  if (store().phase !== 'idle') return;
  if (!selfId) {
    store().set({ phase: 'ended', endedMessage: 'You need to be signed in to place a call.', endedIsError: true });
    return;
  }

  session += 1;
  const mySession = session;
  role = 'caller';
  store().set({
    phase: 'outgoing',
    conversationId: params.conversationId,
    peer: params.peer,
    callId: null,
    muted: false,
    speakerOn: false,
    connectedAt: null,
    endedMessage: null,
    endedIsError: false,
  });

  try {
    if (!(await ensureMicPermission())) {
      throw new Error('Microphone permission is needed to place a call. You can enable it in Settings.');
    }
    if (session !== mySession) return;

    await prepareConnection();
    if (session !== mySession || !pc) {
      releaseMedia();
      return;
    }

    const offer = await pc.createOffer({});
    await pc.setLocalDescription(offer);
    if (session !== mySession || !pc) return;

    const res = await createCall({
      conversationId: params.conversationId,
      callerId: selfId,
      calleeId: params.calleeId,
      offer: { type: offer.type as SessionDescription['type'], sdp: offer.sdp },
    });
    if (!res.success || !res.data) throw new Error(res.error || 'Could not start the call');

    if (session !== mySession) {
      // Caller hung up while the row was being created — don't leave it ringing.
      await transitionCall(res.data.id, 'missed', ['ringing']);
      return;
    }

    currentCallId = res.data.id;
    store().set({ callId: res.data.id });
    flushLocalCandidates();
    audio(() => InCallManager.start({ media: 'audio', ringback: '_DEFAULT_' }), 'ringback');
    ringTimer = setTimeout(() => {
      void noAnswer();
    }, RING_TIMEOUT_MS);
    void syncSignals();
  } catch (err) {
    if (session !== mySession) return;
    teardown(describeError(err, 'Could not start the call'), true);
  }
}

async function noAnswer() {
  const callId = currentCallId;
  if (!callId || store().phase !== 'outgoing') return;
  teardown('No answer');
  const res = await transitionCall(callId, 'missed', ['ringing']);
  if (!res.success) console.warn('[call] could not mark call missed:', res.error);
}

export async function acceptCall() {
  const row = incomingRow;
  if (!row || store().phase !== 'incoming' || !selfId) return;
  const mySession = session;
  if (ringTimer) clearTimeout(ringTimer);
  ringTimer = null;
  audio(() => InCallManager.stopRingtone(), 'stop ringtone');
  store().set({ phase: 'connecting' });

  try {
    if (!(await ensureMicPermission())) {
      throw new Error('Microphone permission is needed to answer. You can enable it in Settings.');
    }
    if (session !== mySession) return;

    // Re-read the row: the caller may have cancelled while the phone was ringing.
    const fresh = await getCall(row.id);
    if (session !== mySession) return;
    if (!fresh.success) throw new Error(fresh.error || 'Could not load the call');
    if (!fresh.data || fresh.data.status !== 'ringing' || !fresh.data.offer) {
      teardown('The caller hung up');
      return;
    }

    await prepareConnection();
    if (session !== mySession || !pc) {
      releaseMedia();
      return;
    }
    await applyRemoteDescription(fresh.data.offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    if (session !== mySession) return;

    const res = await transitionCall(row.id, 'accepted', ['ringing'], {
      answer: { type: answer.type, sdp: answer.sdp },
    });
    if (!res.success) throw new Error(res.error || 'Could not answer the call');
    if (session !== mySession) {
      await transitionCall(row.id, 'ended', ['accepted']);
      return;
    }
    if (!res.data) {
      teardown('The caller hung up');
      return;
    }

    audio(() => InCallManager.start({ media: 'audio' }), 'audio start');
    flushLocalCandidates();
    void syncSignals();
  } catch (err) {
    if (session !== mySession) return;
    const callId = currentCallId;
    teardown(describeError(err, 'Could not answer the call'), true);
    if (callId) await transitionCall(callId, 'ended', ['ringing', 'accepted']);
  }
}

export async function declineCall() {
  const callId = currentCallId;
  if (!callId || store().phase !== 'incoming') return;
  teardown(null);
  const res = await transitionCall(callId, 'declined', ['ringing']);
  if (!res.success) console.warn('[call] could not decline call:', res.error);
}

/** Hang up (or cancel while ringing). */
export async function endCall() {
  const { phase } = store();
  const callId = currentCallId;
  if (phase === 'idle' || phase === 'ended') return;
  if (phase === 'incoming') return declineCall();

  teardown(phase === 'outgoing' ? 'Call cancelled' : 'Call ended');
  if (!callId) return; // row not created yet; startCall cleans it up when it resolves
  const res =
    phase === 'outgoing'
      ? await transitionCall(callId, 'missed', ['ringing'])
      : await transitionCall(callId, 'ended', ['ringing', 'accepted']);
  if (!res.success) console.warn('[call] could not end call:', res.error);
}

export function toggleMute() {
  const next = !store().muted;
  localStream?.getAudioTracks().forEach((track: any) => {
    track.enabled = !next;
  });
  store().set({ muted: next });
}

export function toggleSpeaker() {
  const next = !store().speakerOn;
  audio(() => InCallManager.setForceSpeakerphoneOn(next), 'speaker');
  store().set({ speakerOn: next });
}

// ---- realtime listener -----------------------------------------------------

async function handleIncoming(row: CallRow) {
  if (!selfId || row.calleeId !== selfId || row.status !== 'ringing') return;
  if (Date.now() - new Date(row.createdAt).getTime() > RING_WINDOW_MS) return;
  if (row.id === currentCallId) return;

  if (store().phase !== 'idle') {
    // Already on another call (or showing one) — tell the caller we can't pick up.
    await transitionCall(row.id, 'declined', ['ringing']);
    return;
  }

  session += 1;
  const mySession = session;
  currentCallId = row.id;
  incomingRow = row;
  role = 'callee';

  const summary = await getProfileSummaries([row.callerId]);
  if (session !== mySession) return;
  const person = summary.success ? summary.data?.[0] : undefined;
  if (!summary.success) console.warn('[call] could not load caller profile:', summary.error);

  store().set({
    phase: 'incoming',
    callId: row.id,
    conversationId: row.conversationId,
    peer: {
      userId: row.callerId,
      name: person?.name ?? 'Your match',
      photoUrl: person?.photoUrl ?? null,
    },
    muted: false,
    speakerOn: false,
    connectedAt: null,
    endedMessage: null,
    endedIsError: false,
  });
  audio(() => InCallManager.startRingtone('_DEFAULT_', [0, 600, 800], 'default', RING_TIMEOUT_MS / 1000), 'ringtone');
  ringTimer = setTimeout(() => {
    if (store().phase === 'incoming' && session === mySession) teardown('Missed call');
  }, RING_TIMEOUT_MS + 5_000);
}

function handleCallChange(eventType: string, row: CallRow) {
  if (eventType === 'INSERT') {
    void handleIncoming(row);
    return;
  }
  if (eventType !== 'UPDATE' || row.id !== currentCallId) return;

  const phase = store().phase;
  if (row.status === 'accepted') {
    if (role === 'caller' && row.answer && !remoteDescSet && pc) {
      if (ringTimer) clearTimeout(ringTimer);
      ringTimer = null;
      audio(() => InCallManager.stopRingback(), 'stop ringback');
      store().set({ phase: 'connecting' });
      const mySession = session;
      applyRemoteDescription(row.answer).catch((err) => {
        if (session === mySession) void failCall(describeError(err, 'Could not connect the call'));
      });
    }
    return;
  }
  if (row.status === 'declined') {
    teardown(role === 'caller' ? 'Call declined' : null);
  } else if (row.status === 'missed') {
    teardown(phase === 'incoming' ? 'Missed call' : 'No answer');
  } else if (row.status === 'ended') {
    teardown('Call ended');
  }
}

async function checkRingingCalls() {
  if (!selfId || store().phase !== 'idle') return;
  const res = await getRingingCallsFor(selfId, RING_WINDOW_MS);
  if (!res.success) {
    console.warn('[call] could not check for incoming calls:', res.error);
    return;
  }
  if (res.data && res.data.length > 0) void handleIncoming(res.data[0]);
}

/** Starts listening for incoming calls and call updates. Returns a cleanup function. */
export function startCallListener(userId: string): () => void {
  selfId = userId;

  const channel = supabase
    .channel(`calls:${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'calls' }, (payload: any) => {
      if (!payload.new || !payload.new.id) return;
      handleCallChange(payload.eventType, mapCallRow(payload.new));
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals' }, (payload: any) => {
      if (payload.new) handleSignal(mapSignalRow(payload.new));
    })
    .subscribe((status, err) => {
      if (status === 'SUBSCRIBED') void checkRingingCalls();
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn('[call] realtime channel problem — incoming calls may not ring:', status, err);
      }
    });

  const appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state === 'active') void checkRingingCalls();
  });

  return () => {
    appStateSub.remove();
    supabase.removeChannel(channel);
    if (store().phase !== 'idle') {
      const callId = currentCallId;
      const phase = store().phase;
      teardown(null);
      if (callId) {
        void transitionCall(callId, phase === 'incoming' ? 'declined' : 'ended', ['ringing', 'accepted']);
      }
    }
    selfId = null;
  };
}
