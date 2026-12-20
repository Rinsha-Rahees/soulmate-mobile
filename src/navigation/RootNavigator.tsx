// RootNavigator — switches between AuthNavigator (not signed in, or signed
// in but still mid-onboarding) and AppNavigator (signed in AND a profile
// has been submitted). Gating on profile completion — not just auth — is
// what keeps someone who has verified their OTP but not yet finished the
// 7-step flow inside Onboarding instead of being dropped into the app.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '@/hooks/useAuth';
import { useCurrentProfile } from '@/hooks/useProfiles';
import { useProfileStore } from '@/store/profileStore';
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

function useProfileHydrated() {
  const [hydrated, setHydrated] = useState(() => useProfileStore.persist.hasHydrated());

  useEffect(() => {
    if (hydrated) return;
    const unsub = useProfileStore.persist.onFinishHydration(() => setHydrated(true));
    // In case hydration finished between the initial state read and the subscribe call.
    if (useProfileStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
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
  const { isAuthenticated, isHydrating } = useAuth();
  const currentProfile = useProfileStore((s) => s.currentProfile);
  const isProfileHydrated = useProfileHydrated();

  // Refreshes the cached profile from Supabase (the real, fully-mapped
  // shape — see getProfile) as soon as we're signed in, so a profile
  // object cached from before the submitProfile fix below (or any other
  // stale/partial cache) gets silently replaced with the correct one
  // instead of persisting forever in AsyncStorage.
  useCurrentProfile(isAuthenticated);

  if (isHydrating || !isProfileHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper }}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  const hasCompletedOnboarding = isAuthenticated && !!currentProfile;

  return (
    <>
    <NavigationContainer>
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
