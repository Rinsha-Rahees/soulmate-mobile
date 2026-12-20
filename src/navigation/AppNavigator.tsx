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
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { colors } from '@/theme';
import { useAuthStore } from '@/store/authStore';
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

const AppNavigator: React.FC = () => {
  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  // Drives the Likes tab's badge — same count LikesScreen itself renders,
  // both backed by the same cached query, so they never disagree.
  const { likes } = useLikesReceived(currentUserId);
  const likesCount = likes.length;

  return (
    <Tab.Navigator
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
          tabBarStyle: FULLSCREEN_ROUTES.includes(getFocusedRouteNameFromRoute(route) ?? '')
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

export default AppNavigator;
