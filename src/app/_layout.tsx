import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';

import { DatabaseProvider } from '@/db/provider';
import { Typography, fontAssets, useColors, useIsDark, useNavigationTheme } from '@/theme';

// Mantém a tela de abertura até as fontes e o banco estarem prontos.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const navigationTheme = useNavigationTheme();
  const colors = useColors();
  const dark = useIsDark();

  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <DatabaseProvider onReady={hideSplash}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.primary,
            headerTitleStyle: { fontFamily: Typography.heading.fontFamily, color: colors.text },
            contentStyle: { backgroundColor: colors.background },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="registrar"
            options={{ presentation: 'modal', title: 'Registrar leitura' }}
          />
          <Stack.Screen
            name="livro/buscar"
            options={{ presentation: 'modal', title: 'Adicionar livro' }}
          />
          <Stack.Screen
            name="livro/novo"
            options={{ presentation: 'modal', title: 'Dados do livro' }}
          />
          <Stack.Screen name="livro/[id]/index" options={{ title: 'Livro' }} />
          <Stack.Screen
            name="livro/[id]/editar"
            options={{ presentation: 'modal', title: 'Editar livro' }}
          />
        </Stack>
      </DatabaseProvider>
    </ThemeProvider>
  );
}
