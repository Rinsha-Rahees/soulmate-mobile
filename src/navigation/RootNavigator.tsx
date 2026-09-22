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
import OnboardingFlow from '@/screens/onboarding/OnboardingFlow';
import VerifyScreen from '@/screens/profile/VerifyScreen';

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
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
        {!hasCompletedOnboarding ? (
          <Stack.Screen name="Auth" component={AuthNavigator} options={{ animation: 'none' }} />
        ) : (
          <>
            <Stack.Screen name="App" component={AppNavigator} options={{ animation: 'none' }} />
            {/* Reuses the same 7-step flow (in edit mode — see onboardingStore.startEditing)
                as a full-screen modal on top of the tabs, so "Edit profile & answers"
                doesn't need a second implementation of every step. */}
            <Stack.Screen
              name="EditProfile"
              component={OnboardingFlow}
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
  );
};

export default RootNavigator;
