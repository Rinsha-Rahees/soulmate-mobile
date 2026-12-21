jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: (effect) => effect() }));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/profiles.api', () => ({ getCurrentProfile: jest.fn() }));
jest.mock('../src/store/profileStore', () => ({ useProfileStore: jest.fn() }));
jest.mock('../src/store/authStore', () => ({ useAuthStore: { getState: jest.fn() } }));

const { useQuery } = require('@tanstack/react-query');
const { getCurrentProfile } = require('../src/api/profiles.api');
const { useProfileStore } = require('../src/store/profileStore');
const { useAuthStore } = require('../src/store/authStore');
const { useCurrentProfile } = require('../src/hooks/useProfiles');

const setCurrentProfile = jest.fn();
const profile = { userId: 'user-a', name: 'Existing profile' };

beforeEach(() => {
  jest.clearAllMocks();
  useProfileStore.mockImplementation((selector) => selector({ setCurrentProfile }));
  useAuthStore.getState.mockReturnValue({ session: { user: { id: 'user-a' } } });
  useQuery.mockReturnValue({ data: profile });
});

test('profile query is scoped to the authenticated user', () => {
  useCurrentProfile('user-a');
  expect(useQuery).toHaveBeenLastCalledWith(expect.objectContaining({ queryKey: ['currentProfile', 'user-a'], enabled: true, staleTime: 0 }));

  useCurrentProfile('user-b');
  expect(useQuery).toHaveBeenLastCalledWith(expect.objectContaining({ queryKey: ['currentProfile', 'user-b'] }));
});

test('cached profile results restore the local profile store', () => {
  useCurrentProfile('user-a');
  expect(setCurrentProfile).toHaveBeenCalledWith(profile);
});

test('late results from a previous account cannot overwrite the active profile', () => {
  useAuthStore.getState.mockReturnValue({ session: { user: { id: 'user-b' } } });
  useCurrentProfile('user-a');
  expect(setCurrentProfile).not.toHaveBeenCalled();
});

test('profile lookup errors propagate to React Query', async () => {
  getCurrentProfile.mockResolvedValue({ success: false, data: null, error: 'Connection failed' });
  useCurrentProfile('user-a');
  await expect(useQuery.mock.calls[0][0].queryFn()).rejects.toThrow('Connection failed');
});
