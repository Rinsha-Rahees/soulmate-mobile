jest.mock('react-native', () => ({
  View: ({ children }) => children,
  Text: ({ children }) => children,
  ActivityIndicator: () => 'Loading profile',
}));
jest.mock('@react-navigation/native', () => ({ NavigationContainer: ({ children }) => children }));
jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }) => children,
    Screen: ({ name }) => name,
  }),
}));
jest.mock('../src/hooks/useAuth', () => ({ useAuth: jest.fn() }));
jest.mock('../src/hooks/useProfiles', () => ({ useCurrentProfile: jest.fn() }));
jest.mock('../src/store/profileStore', () => ({
  useProfileStore: Object.assign(jest.fn(), { persist: { hasHydrated: () => true } }),
}));
jest.mock('../src/store/onboardingStore', () => ({
  useOnboardingStore: { persist: { hasHydrated: () => true } },
}));
jest.mock('../src/store/authStore', () => ({ useAuthStore: jest.fn() }));
jest.mock('../src/components/common/Button', () => ({ Button: ({ label }) => label }));
jest.mock('../src/navigation/AuthNavigator', () => () => null);
jest.mock('../src/navigation/AppNavigator', () => () => null);
jest.mock('../src/screens/profile/EditProfileScreen', () => () => null);
jest.mock('../src/screens/profile/ProfilePreviewScreen', () => () => null);
jest.mock('../src/screens/profile/VerifyScreen', () => () => null);
jest.mock('../src/components/calls/CallOverlay', () => ({ CallOverlay: () => null }));
jest.mock('../src/services/callEngine', () => ({ startCallListener: jest.fn() }));

const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server.node');
const { useAuth } = require('../src/hooks/useAuth');
const { useCurrentProfile } = require('../src/hooks/useProfiles');
const { useProfileStore } = require('../src/store/profileStore');
const RootNavigator = require('../src/navigation/RootNavigator').default;

const existingProfile = { userId: 'user-a', name: 'Existing profile' };

const renderNavigator = (query, currentProfile = null) => {
  useCurrentProfile.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    isFetching: false,
    isFetchedAfterMount: true,
    fetchStatus: 'idle',
    ...query,
  });
  useProfileStore.mockImplementation((selector) => selector({ currentProfile }));
  return renderToStaticMarkup(React.createElement(RootNavigator));
};

beforeEach(() => {
  useAuth.mockReturnValue({ user: { id: 'user-a' }, isHydrating: false });
});

test('waits for the profile lookup after OTP verification', () => {
  expect(renderNavigator({ isPending: true, isFetching: true })).toBe('Loading profile');
  expect(useCurrentProfile).toHaveBeenCalledWith('user-a');
});

test('restores returning users to the app after their own profile is loaded', () => {
  expect(renderNavigator({ data: existingProfile })).toBe('Loading profile');
  expect(renderNavigator({ data: existingProfile }, existingProfile)).toContain('App');
});

test('only an account with no existing profile enters onboarding', () => {
  expect(renderNavigator({ data: null })).toBe('Auth');
  expect(renderNavigator({ data: null, isFetching: true, isFetchedAfterMount: false })).toBe('Loading profile');
});

test('a failed or offline profile lookup offers recovery instead of onboarding', () => {
  expect(renderNavigator({ isError: true, error: new Error('Network error') })).toContain('Try again');
  expect(renderNavigator({ fetchStatus: 'paused', isPending: true })).toContain('Try again');
});

test('an old cached profile cannot open another user account', () => {
  expect(renderNavigator({ data: existingProfile }, { userId: 'user-b' })).toBe('Loading profile');
});
