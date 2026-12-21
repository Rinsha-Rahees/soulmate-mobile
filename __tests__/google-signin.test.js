jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('../src/api/supabase', () => ({
  supabase: { auth: { signInWithOAuth: jest.fn(), exchangeCodeForSession: jest.fn() } },
}));

const { Platform } = require('react-native');
const { openAuthSessionAsync } = require('expo-web-browser');
const { supabase } = require('../src/api/supabase');
const { signInWithGoogle } = require('../src/api/auth.api');

const authorizeUrl = 'https://example.supabase.co/auth/v1/authorize?provider=google';
const user = { id: 'same-user', email: 'person@example.com' };
const session = { user, access_token: 'test-token', refresh_token: 'test-refresh', expires_at: 123 };

beforeEach(() => {
  jest.resetAllMocks();
  Platform.OS = 'android';
  supabase.auth.signInWithOAuth.mockResolvedValue({ data: { url: authorizeUrl, flowId: 'flow-test' }, error: null });
});

test('native Google OAuth exchanges the callback code and restores the same Supabase user', async () => {
  openAuthSessionAsync.mockResolvedValue({ type: 'success', url: 'soulmate://auth/callback?code=valid-code' });
  supabase.auth.exchangeCodeForSession.mockResolvedValue({ data: { user, session }, error: null });
  const result = await signInWithGoogle();
  expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'soulmate://auth/callback', skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  expect(openAuthSessionAsync).toHaveBeenCalledWith(authorizeUrl, 'soulmate://auth/callback');
  expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith('valid-code', { flowId: 'flow-test' });
  expect(result.data.user).toMatchObject(user);
});

test('web OAuth redirects to the callback on the current web origin', async () => {
  Platform.OS = 'web';
  global.window = { location: { origin: 'https://godlessduo.com' } };
  try {
    expect(await signInWithGoogle()).toEqual({ data: null, error: null, success: true });
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://godlessduo.com/auth/callback', skipBrowserRedirect: false, queryParams: { prompt: 'select_account' } },
    });
    expect(openAuthSessionAsync).not.toHaveBeenCalled();
  } finally {
    delete global.window;
  }
});

test('cancelling the native browser keeps the user on the login screen', async () => {
  openAuthSessionAsync.mockResolvedValue({ type: 'cancel' });
  expect(await signInWithGoogle()).toEqual({ data: null, error: null, success: true });
  expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
});

test('a callback from an unexpected URL cannot exchange a code', async () => {
  openAuthSessionAsync.mockResolvedValue({ type: 'success', url: 'https://other.example/?code=invalid' });
  expect(await signInWithGoogle()).toMatchObject({ success: false, error: 'Unexpected sign-in callback' });
  expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
});

test('an OAuth provider configuration error is returned to the login screen', async () => {
  supabase.auth.signInWithOAuth.mockResolvedValue({ data: { url: null }, error: { message: 'Provider disabled' } });
  expect(await signInWithGoogle()).toMatchObject({ success: false, error: 'Provider disabled' });
});
