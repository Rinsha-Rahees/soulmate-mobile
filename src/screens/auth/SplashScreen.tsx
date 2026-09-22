// SplashScreen — brief branded loader shown once on cold start (fonts are
// already loaded by the time this renders — see root App.tsx) before
// handing off to onboarding's Step0Account (phone entry).
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '@/theme';

type Props = NativeStackScreenProps<any, 'Splash'>;

const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 900);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.logoMark}>
        <Text style={styles.logoInitial}>S</Text>
      </View>
      <Text style={styles.wordmark}>SoulMate</Text>
      <Text style={styles.tagline}>Secular Connect</Text>
      <Text style={styles.subtagline}>For atheists, agnostics & non-religious people</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoMark: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.yellow,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  logoInitial: { fontFamily: 'Nunito_900Black', fontSize: 34, color: colors.ink },
  wordmark: { fontFamily: 'Nunito_900Black', fontSize: 30, letterSpacing: -0.7, color: colors.paper },
  tagline: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, color: colors.yellow, marginTop: 6 },
  subtagline: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12.5,
    color: 'rgba(251,248,240,.75)',
    textAlign: 'center',
    marginTop: 22,
    lineHeight: 18,
  },
});

export default SplashScreen;
