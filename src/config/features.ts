// Feature flags — flip a flag to ship/hide a feature without deleting its code.
export const FEATURES = {
  // In-app voice calls (WebRTC). Hidden for the beta: the call button in Chat
  // and the incoming-call listener are both off. All call code (callEngine,
  // CallOverlay, supabase/calls.sql) stays in the project — set to true and
  // rebuild once calls are tested end to end.
  voiceCalls: false,
} as const;
