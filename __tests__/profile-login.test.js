jest.mock('../src/api/supabase', () => {
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    single: jest.fn(),
    maybeSingle: jest.fn(),
  };
  return {
    supabase: {
      auth: { getUser: jest.fn() },
      from: jest.fn(() => query),
    },
    query,
  };
});

const { supabase, query } = require('../src/api/supabase');
const { getCurrentProfile } = require('../src/api/profiles.api');
const { submitProfile } = require('../src/api/onboarding.api');

const savedProfile = {
  id: 'profile-a',
  user_id: 'user-a',
  name: 'Existing profile',
  dob: '1995-01-01',
  profile_photos: [],
  profile_prompts: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  supabase.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-a' } }, error: null });
});

test('returns the existing profile for a returning user', async () => {
  query.maybeSingle.mockResolvedValue({ data: savedProfile, error: null });

  const result = await getCurrentProfile('user-a');

  expect(result.success).toBe(true);
  expect(result.data).toMatchObject({ userId: 'user-a', name: 'Existing profile' });
  expect(query.eq).toHaveBeenCalledWith('user_id', 'user-a');
});

test('distinguishes a new account from a failed profile lookup', async () => {
  query.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
  expect(await getCurrentProfile('user-a')).toEqual({ success: true, data: null, error: null });

  query.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'Network error' } });
  expect(await getCurrentProfile('user-a')).toEqual({ success: false, data: null, error: 'Network error' });
});

test('rejects a profile lookup for a different authenticated account', async () => {
  const result = await getCurrentProfile('user-b');

  expect(result.success).toBe(false);
  expect(supabase.from).not.toHaveBeenCalled();
});

test('duplicate onboarding save restores the original profile', async () => {
  query.single.mockResolvedValue({ data: null, error: { code: '23505', message: 'Duplicate profile' } });
  query.maybeSingle.mockResolvedValue({ data: savedProfile, error: null });

  const result = await submitProfile('user-a', {
    editing: false,
    name: 'New draft',
    dobYear: '1995',
    dobMonth: '1',
    dobDay: '1',
    photos: [],
  });

  expect(result.success).toBe(true);
  expect(result.data).toMatchObject({ id: 'profile-a', name: 'Existing profile' });
  expect(supabase.from.mock.calls).toEqual([['profiles'], ['profiles']]);
});
