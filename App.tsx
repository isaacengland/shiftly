import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Car, FileText, BarChart3, User } from 'lucide-react-native';
import { type Session } from '@supabase/supabase-js';
import DashScreen from './src/screens/DashScreen';
import SessionHistoryScreen from './src/screens/SessionHistoryScreen';
import LogFormScreen from './src/screens/LogFormScreen';
import SessionDetailScreen from './src/screens/SessionDetailScreen';
import StatsScreen from './src/screens/StatsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import VehiclesScreen from './src/screens/VehiclesScreen';
import AuthScreen from './src/screens/AuthScreen';
import { colors } from './src/theme';
import { supabase } from './src/lib/supabase';
import { useSettingsStore } from './src/store/settingsStore';

const Tab = createBottomTabNavigator();
const LogStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

const stackOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.foreground,
  headerTitleStyle: { fontWeight: '600' as const },
  contentStyle: { backgroundColor: colors.background },
};

// LogNavigator and ProfileNavigator are nested stacks inside the bottom tab
// so each tab maintains its own navigation history. Nesting is also needed for
// screens (LogForm, SessionDetail, Vehicles) that shouldn't have a visible tab bar.
function LogNavigator() {
  return (
    <LogStack.Navigator screenOptions={stackOptions}>
      <LogStack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ title: 'Log' }} />
      <LogStack.Screen name="LogForm" component={LogFormScreen} options={{ title: 'Log Session' }} />
      <LogStack.Screen name="SessionDetail" component={SessionDetailScreen} options={{ title: 'Session Details' }} />
    </LogStack.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={stackOptions}>
      <ProfileStack.Screen name="ProfileHome" component={ProfileScreen} options={{ title: 'Profile' }} />
      <ProfileStack.Screen name="Vehicles" component={VehiclesScreen} options={{ title: 'Vehicles' }} />
    </ProfileStack.Navigator>
  );
}

function MainApp() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, size }) => {
            const icons: Record<string, React.ReactElement> = {
              Dash:    <Car size={size} color={color} />,
              Log:     <FileText size={size} color={color} />,
              Stats:   <BarChart3 size={size} color={color} />,
              Profile: <User size={size} color={color} />,
            };
            return icons[route.name];
          },
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.mutedForeground,
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.foreground,
          headerTitleStyle: { fontWeight: '600' as const },
        })}
      >
        <Tab.Screen name="Dash" component={DashScreen} />
        <Tab.Screen name="Log" component={LogNavigator} options={{ headerShown: false }} />
        <Tab.Screen name="Stats" component={StatsScreen} />
        <Tab.Screen name="Profile" component={ProfileNavigator} options={{ headerShown: false }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const loadSettings = useSettingsStore((s) => s.load);

  useEffect(() => {
    // Load settings early so gasPrice and other preferences are available
    // before any screen mounts and makes decisions based on them.
    loadSettings();

    // Check for an existing session on launch to avoid flashing the auth screen
    // for already-authenticated users.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    // Subscribe to auth state changes so the gate between MainApp and
    // AuthScreen responds automatically to sign-in and sign-out events
    // without requiring a manual re-check.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Render nothing during the initial session check to prevent a visible
  // flash of the auth screen for authenticated users.
  if (loading) return null;

  return session ? <MainApp /> : <AuthScreen />;
}
