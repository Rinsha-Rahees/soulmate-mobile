// AppNavigator — the authenticated, onboarded app: 4 bottom tabs (Discover,
// Likes, Matches, Profile) — matches SoulMate.dc.html's isDiscover/isLikes/
// isMatches/isProfile screens and its 4-tab bottom bar. Discover, Likes and
// Matches are each a small stack: Discover and Likes so "see full profile"
// can push ProfileDetail without leaving the tab, Matches so opening a
// conversation pushes Chat without leaving the tab (and so a
// match-celebration "Send a message" tap elsewhere in the app can deep-link
// straight into `MatchesTab` > `Chat` via a nested navigate). Each tab's
// stack root is wrapped in an ErrorBoundary so a crash in one tab shows a
// real error instead of leaving that tab blank.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { colors } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { DESKTOP_NAV_WIDTH, useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useLikesReceived } from '@/hooks/useLikes';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { DiscoverScreen } from '@/screens/discovery/DiscoverScreen';
import { DetailScreen } from '@/screens/discovery/DetailScreen';
import { LikesScreen } from '@/screens/likes/LikesScreen';
import { MatchesScreen } from '@/screens/matches/MatchesScreen';
import { ChatScreen } from '@/screens/matches/ChatScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const LikesStackNav = createNativeStackNavigator();
const MatchesStackNav = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const DiscoveryStack = () => (
  <ErrorBoundary label="Discover">
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      <Stack.Screen name="DiscoveryHome" component={DiscoverScreen} />
      <Stack.Screen name="ProfileDetail" component={DetailScreen} options={{ animation: 'slide_from_right' }} />
    </Stack.Navigator>
  </ErrorBoundary>
);

const LikesStack = () => (
  <ErrorBoundary label="Likes">
    <LikesStackNav.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      <LikesStackNav.Screen name="LikesHome" component={LikesScreen} />
      <LikesStackNav.Screen name="ProfileDetail" component={DetailScreen} options={{ animation: 'slide_from_right' }} />
    </LikesStackNav.Navigator>
  </ErrorBoundary>
);

const MatchesStack = () => (
  <ErrorBoundary label="Matches">
    <MatchesStackNav.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      <MatchesStackNav.Screen name="MatchesList" component={MatchesScreen} />
      <MatchesStackNav.Screen name="Chat" component={ChatScreen} options={{ animation: 'slide_from_right' }} />
    </MatchesStackNav.Navigator>
  </ErrorBoundary>
);

const ProfileTabScreen = () => (
  <ErrorBoundary label="Profile">
    <ProfileScreen />
  </ErrorBoundary>
);

const DiscoverIcon = ({ focused }: { focused: boolean }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={focused ? colors.ink : colors.mutedLight} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={5} y={3} width={14} height={15} rx={3} />
    <Path d="M8 21h8" />
  </Svg>
);

// Heart — "Likes" (people who liked you). Matches SoulMate.dc.html's Likes
// tab icon exactly.
const LikesIcon = ({ focused }: { focused: boolean }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={focused ? colors.ink : colors.mutedLight} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 20s-7-4.2-7-9.1A4 4 0 0 1 12 7.6 4 4 0 0 1 19 10.9C19 15.8 12 20 12 20z" />
  </Svg>
);

// Speech bubble — "Matches" (conversations). The heart previously lived
// here instead of on Likes, which didn't exist as its own tab.
const MatchesIcon = ({ focused }: { focused: boolean }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={focused ? colors.ink : colors.mutedLight} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </Svg>
);

const ProfileIcon = ({ focused }: { focused: boolean }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={focused ? colors.ink : colors.mutedLight} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={8} r={4} />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Svg>
);

const TAB_BAR_STYLE = {
  backgroundColor: colors.paper,
  borderTopColor: colors.line,
  borderTopWidth: 1.5,
  height: 60,
  paddingBottom: 8,
  paddingTop: 6,
} as const;

// Screens inside a tab's stack that take over the whole screen (the tab bar
// is hidden while they're open) — a conversation needs the room, and the
// keyboard would otherwise push the bar up above the input.
const FULLSCREEN_ROUTES = ['Chat'];

const DesktopTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const profile = useProfileStore((s) => s.currentProfile);

  return (
    <View style={desktopStyles.sidebar}>
      <View style={desktopStyles.brand}>
        <View style={desktopStyles.brandMark}>
          <Text style={desktopStyles.brandInitial}>S</Text>
        </View>
        <View>
          <Text style={desktopStyles.brandName}>SoulMate</Text>
          <Text style={desktopStyles.brandTagline}>Secular Connect</Text>
        </View>
      </View>
      <View style={desktopStyles.links}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : route.name;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              activeOpacity={0.8}
              onPress={onPress}
              style={[desktopStyles.link, focused && desktopStyles.linkSelected]}
            >
              {options.tabBarIcon?.({ focused, color: focused ? colors.green : colors.muted, size: 22 })}
              <Text style={[desktopStyles.linkText, focused && desktopStyles.linkTextSelected]}>{label}</Text>
              {options.tabBarBadge !== undefined && (
                <Text style={desktopStyles.badge}>{options.tabBarBadge}</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity style={desktopStyles.account} onPress={() => navigation.navigate('ProfileTab')} activeOpacity={0.8} accessibilityLabel="My profile">
        <View style={desktopStyles.avatar}>
          {profile?.photos?.[0]?.url ? (
            <Image source={{ uri: profile.photos[0].url }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : <Text style={desktopStyles.avatarInitial}>{profile?.name?.charAt(0)?.toUpperCase() || 'S'}</Text>}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={desktopStyles.accountName} numberOfLines={1}>{profile?.name || 'My profile'}</Text>
          <Text style={desktopStyles.accountLabel}>View profile</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const AppNavigator: React.FC = () => {
  const { isDesktop } = useResponsiveLayout();
  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  // Drives the Likes tab's badge — same count LikesScreen itself renders,
  // both backed by the same cached query, so they never disagree.
  const { likes } = useLikesReceived(currentUserId);
  const likesCount = likes.length;

  return (
    <Tab.Navigator
      tabBar={isDesktop ? (props) => <DesktopTabBar {...props} /> : undefined}
      sceneContainerStyle={isDesktop ? { marginLeft: DESKTOP_NAV_WIDTH } : undefined}
      screenOptions={{
        headerShown: false,
        tabBarStyle: TAB_BAR_STYLE,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.mutedLight,
        tabBarLabelStyle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11, marginTop: 2 },
      }}
    >
      <Tab.Screen
        name="DiscoveryTab"
        component={DiscoveryStack}
        options={{ tabBarLabel: 'Discover', tabBarIcon: DiscoverIcon }}
      />
      <Tab.Screen
        name="LikesTab"
        component={LikesStack}
        options={{
          tabBarLabel: 'Likes',
          tabBarIcon: LikesIcon,
          tabBarBadge: likesCount > 0 ? likesCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.yellow,
            color: colors.ink,
            borderWidth: 1.5,
            borderColor: colors.ink,
            fontFamily: 'Nunito_900Black',
            fontSize: 9.5,
          },
        }}
      />
      <Tab.Screen
        name="MatchesTab"
        component={MatchesStack}
        options={({ route }) => ({
          tabBarLabel: 'Matches',
          tabBarIcon: MatchesIcon,
          tabBarStyle: !isDesktop && FULLSCREEN_ROUTES.includes(getFocusedRouteNameFromRoute(route) ?? '')
            ? { display: 'none' }
            : TAB_BAR_STYLE,
        })}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileTabScreen}
        options={{ tabBarLabel: 'Profile', tabBarIcon: ProfileIcon }}
      />
    </Tab.Navigator>
  );
};

const desktopStyles = StyleSheet.create({
  sidebar: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: DESKTOP_NAV_WIDTH,
    backgroundColor: colors.white, borderRightWidth: 1, borderRightColor: colors.line,
    paddingHorizontal: 16, paddingVertical: 24, zIndex: 5,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, marginBottom: 44 },
  brandMark: { width: 43, height: 43, backgroundColor: colors.yellow, borderRadius: 22, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  brandInitial: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.ink },
  brandName: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.green, letterSpacing: -0.5 },
  brandTagline: { fontFamily: 'Nunito_700Bold', fontSize: 10.5, color: colors.muted },
  links: { flex: 1, gap: 8 },
  link: { minHeight: 52, borderRadius: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 13 },
  linkSelected: { backgroundColor: colors.sage, borderWidth: 1, borderColor: colors.sageBorder },
  linkText: { flex: 1, fontFamily: 'Nunito_700Bold', fontSize: 15, color: colors.muted },
  linkTextSelected: { fontFamily: 'Nunito_900Black', color: colors.deepGreen },
  badge: { backgroundColor: colors.yellow, color: colors.ink, borderRadius: 12, minWidth: 23, textAlign: 'center', paddingHorizontal: 5, paddingVertical: 3, fontFamily: 'Nunito_900Black', fontSize: 11 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 6, borderTopWidth: 1, borderTopColor: colors.line },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderColor: colors.line, borderWidth: 1 },
  avatarInitial: { fontFamily: 'Nunito_900Black', color: colors.green, fontSize: 18 },
  accountName: { fontFamily: 'Nunito_900Black', fontSize: 14, color: colors.ink },
  accountLabel: { fontFamily: 'Nunito_600SemiBold', fontSize: 11, color: colors.muted },
});

export default AppNavigator;
