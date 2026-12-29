import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Easing, StyleSheet, type ColorValue } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { AppHeader } from '@/components/app-header';
import { RegisterFab } from '@/components/register-fab';
import { SwipeableTab } from '@/components/swipeable-tab';
import { useReminderRefresh, useReminderTap } from '@/lib/reminder';
import { useWelcomeNextRoute } from '@/lib/welcome';
import { Fonts, useColors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={size} color={color as string} />;
  }
  return TabIcon;
}

/** Rápida e com o movimento logo no começo, para a troca responder na hora. */
const TAB_TRANSITION = {
  animation: 'timing' as const,
  config: { duration: 110, easing: Easing.out(Easing.cubic) },
};

/** Espera antes de montar as outras abas, para não atrasar a abertura do app. */
const PRELOAD_DELAY_MS = 500;

export default function TabsLayout() {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const [preload, setPreload] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setPreload(true), PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  useReminderTap();
  useReminderRefresh();
  useWelcomeNextRoute();

  return (
    <GestureHandlerRootView style={styles.fill}>
      <Tabs
        screenLayout={({ route, children }) => (
          <SwipeableTab name={route.name}>{children}</SwipeableTab>
        )}
        screenOptions={{
          // Cabeçalho fixo com a logo e o botão de Ajustes, igual em todas as abas.
          header: () => <AppHeader />,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: 12 },
          // Com as abas já montadas, a primeira visita a cada uma também é imediata.
          lazy: !preload,
          // A tela nova entra do lado em que a aba dela está.
          animation: reduceMotion ? 'none' : 'shift',
          transitionSpec: TAB_TRANSITION,
          sceneStyle: { backgroundColor: colors.background },
        }}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Hoje', tabBarIcon: tabIcon('today-outline', 'today') }}
        />
        <Tabs.Screen
          name="estante"
          options={{ title: 'Estante', tabBarIcon: tabIcon('library-outline', 'library') }}
        />
        <Tabs.Screen
          name="estatisticas"
          options={{
            title: 'Estatísticas',
            tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart'),
          }}
        />
        <Tabs.Screen
          name="metas"
          options={{ title: 'Metas', tabBarIcon: tabIcon('flag-outline', 'flag') }}
        />
      </Tabs>
      <RegisterFab />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
