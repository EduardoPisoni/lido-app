import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { View, type ColorValue } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { RegisterFab } from '@/components/register-fab';
import { useReminderTap } from '@/lib/reminder';
import { useWelcomeNextRoute } from '@/lib/welcome';
import { Fonts, useColors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={size} color={color as string} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const colors = useColors();
  useReminderTap();
  useWelcomeNextRoute();

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          // Cabeçalho fixo com a logo e o botão de Ajustes, igual em todas as abas.
          header: () => <AppHeader />,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: 12 },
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
    </View>
  );
}
