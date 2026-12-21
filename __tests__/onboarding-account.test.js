jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));

const { useOnboardingStore } = require('../src/store/onboardingStore');
const { getAgeFromDateParts } = require('../src/utils/onboardingValidation');

beforeEach(async () => {
  await useOnboardingStore.persist.rehydrate();
  useOnboardingStore.getState().reset();
});

test('a first-time user starts onboarding after email verification', () => {
  useOnboardingStore.getState().resumeForUser('user-a', 'a@example.com');

  expect(useOnboardingStore.getState()).toMatchObject({ ownerUserId: 'user-a', email: 'a@example.com', step: 1, otp: '' });
});

test('the same signed-in user can resume their saved draft', () => {
  useOnboardingStore.getState().resumeForUser('user-a', 'a@example.com');
  useOnboardingStore.setState({ step: 4, name: 'Saved draft' });
  useOnboardingStore.getState().resumeForUser('user-a', 'a@example.com');

  expect(useOnboardingStore.getState()).toMatchObject({ ownerUserId: 'user-a', step: 4, name: 'Saved draft' });
});

test('another account does not inherit the previous user’s onboarding data', () => {
  useOnboardingStore.getState().resumeForUser('user-a', 'a@example.com');
  useOnboardingStore.setState({ step: 6, name: 'Previous user', photos: [{ path: 'user-a/photo.jpg' }] });
  useOnboardingStore.getState().resumeForUser('user-b', 'b@example.com');

  expect(useOnboardingStore.getState()).toMatchObject({ ownerUserId: 'user-b', step: 1, name: '', photos: [] });
});

test('an older saved draft can be restored for its authenticated email', () => {
  useOnboardingStore.setState({ step: 3, email: 'a@example.com', name: 'Older draft' });
  useOnboardingStore.getState().resumeForUser('user-a', 'a@example.com');

  expect(useOnboardingStore.getState()).toMatchObject({ ownerUserId: 'user-a', step: 3, name: 'Older draft' });
});

test('the adult age requirement uses the full birth date', () => {
  const today = new Date('2026-12-21T12:00:00Z');
  expect(getAgeFromDateParts('2008', '12', '22', today)).toBe(17);
  expect(getAgeFromDateParts('2008', '12', '21', today)).toBe(18);
  expect(getAgeFromDateParts('2008', '2', '30', today)).toBeNull();
  expect(getAgeFromDateParts('2027', '1', '1', today)).toBeNull();
});
