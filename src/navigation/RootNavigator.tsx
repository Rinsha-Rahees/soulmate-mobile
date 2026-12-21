// RootNavigator — switches between AuthNavigator (not signed in, or signed
// in but still mid-onboarding) and AppNavigator (signed in AND a profile
// has been submitted). Gating on profile completion — not just auth — is
// what keeps someone who has verified their OTP but not yet finished the
// 7-step flow inside Onboarding instead of being dropped into the app.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '@/hooks/useAuth';
import { useCurrentProfile } from '@/hooks/useProfiles';
import { useProfileStore } from '@/store/profileStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { Button } from '@/components/common/Button';
import { colors } from '@/theme';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import EditProfileScreen from '@/screens/profile/EditProfileScreen';
import ProfilePreviewScreen from '@/screens/profile/ProfilePreviewScreen';
import VerifyScreen from '@/screens/profile/VerifyScreen';
import { CallOverlay } from '@/components/calls/CallOverlay';
import { startCallListener } from '@/services/callEngine';
import { useAuthStore } from '@/store/authStore';
import { FEATURES } from '@/config/features';

const Stack = createNativeStackNavigator();

const areStoresHydrated = () => useProfileStore.persist.hasHydrated() && useOnboardingStore.persist.hasHydrated();

function useProfileHydrated() {
  const [hydrated, setHydrated] = useState(areStoresHydrated);

  useEffect(() => {
    if (hydrated) return;
    const checkHydration = () => setHydrated(areStoresHydrated());
    const unsubProfile = useProfileStore.persist.onFinishHydration(checkHydration);
    const unsubDraft = useOnboardingStore.persist.onFinishHydration(checkHydration);
    checkHydration();
    return () => {
      unsubProfile();
      unsubDraft();
    };
  }, [hydrated]);

  return hydrated;
}

/**
 * Keeps the incoming-call listener alive for as long as a signed-in user with
 * a finished profile is in the app, and renders the full-screen call UI above
 * every other screen (Modal), so a call can ring on any tab.
 */
const CallRuntime: React.FC = () => {
  const userId = useAuthStore((s) => s.session?.user?.id);

  useEffect(() => {
    if (!FEATURES.voiceCalls || !userId) return;
    return startCallListener(userId);
  }, [userId]);

  return <CallOverlay />;
};

const RootNavigator: React.FC = () => {
  const { user, isHydrating, signOut, isLoading, error: authError } = useAuth(true);
  const userId = user?.id;
  const currentProfile = useProfileStore((s) => s.currentProfile);
  const isProfileHydrated = useProfileHydrated();

  const profileQuery = useCurrentProfile(!isHydrating && isProfileHydrated ? userId : undefined);
  const hasCompletedOnboarding = !!userId && profileQuery.data?.userId === userId && currentProfile?.userId === userId;

  useEffect(() => {
    if (hasCompletedOnboarding) {
      const draft = useOnboardingStore.getState();
      if (!draft.editing && draft.step !== 0) draft.reset();
    }
  }, [hasCompletedOnboarding]);

  if (isHydrating || !isProfileHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper }}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  // A failed or paused lookup does not establish that the account is new.
  // Keep the user out of onboarding until Supabase confirms the profile state.
  if (userId && !profileQuery.data && (profileQuery.isError || profileQuery.fetchStatus === 'paused')) {
    return (
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12, backgroundColor: colors.paper }}>
        <Text style={{ fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.ink }}>Couldn't load your profile</Text>
        <Text style={{ fontFamily: 'Nunito_600SemiBold', color: colors.muted }}>
          {profileQuery.error?.message || 'Check your internet connection and try again.'}
        </Text>
        <Button label="Try again" onPress={() => { void profileQuery.refetch(); }} fullWidth />
        <Button label="Sign out" onPress={() => { void signOut(); }} variant="outline" fullWidth loading={isLoading} />
        {!!authError && <Text style={{ color: colors.error }}>{authError}</Text>}
      </View>
    );
  }

  const waitingForProfile = profileQuery.isPending ||
    (!profileQuery.data && profileQuery.isFetching && !profileQuery.isFetchedAfterMount) ||
    (!!profileQuery.data && !hasCompletedOnboarding);

  if (userId && waitingForProfile) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper }}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  return (
    <>
    <NavigationContainer documentTitle={{ formatter: () => 'Godless Duo' }}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
        {!hasCompletedOnboarding ? (
          <Stack.Screen name="Auth" component={AuthNavigator} options={{ animation: 'none' }} />
        ) : (
          <>
            <Stack.Screen name="App" component={AppNavigator} options={{ animation: 'none' }} />
            {/* One screen with a card per section; each opens its editor in a sheet
                and a single Save writes everything (see EditProfileScreen). */}
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ animation: 'slide_from_bottom', presentation: 'modal' }}
            />
            <Stack.Screen
              name="ProfilePreview"
              component={ProfilePreviewScreen}
              options={{ animation: 'slide_from_bottom', presentation: 'modal' }}
            />
            <Stack.Screen
              name="Verify"
              component={VerifyScreen}
              options={{ animation: 'slide_from_bottom', presentation: 'modal' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
    {hasCompletedOnboarding && FEATURES.voiceCalls ? <CallRuntime /> : null}
    </>
  );
};

export default RootNavigator;
