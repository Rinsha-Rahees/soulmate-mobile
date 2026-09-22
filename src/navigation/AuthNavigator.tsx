// AuthNavigator — pre-app-access stack: a brief branded Splash, then the
// single OnboardingFlow screen, which owns everything from phone-OTP
// (its step 0) through the full 7-step profile build. There is no separate
// phone/OTP screen — SoulMate.dc.html has no such screen either.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '@/theme';
import SplashScreen from '@/screens/auth/SplashScreen';
import OnboardingFlow from '@/screens/onboarding/OnboardingFlow';

const Stack = createNativeStackNavigator();

const AuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'none' }} />
      <Stack.Screen name="Onboarding" component={OnboardingFlow} options={{ animation: 'fade' }} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
