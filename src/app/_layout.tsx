import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';

import { DatabaseProvider } from '@/db/provider';
import { restoreTheme } from '@/lib/theme-choice';
import { useWelcomeDone } from '@/lib/welcome';
import { Typography, fontAssets, useColors, useIsDark, useNavigationTheme } from '@/theme';

// Mantém a tela de abertura até as fontes e o banco estarem prontos.
SplashScreen.preventAutoHideAsync();
restoreTheme();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const navigationTheme = useNavigationTheme();
  const dark = useIsDark();

  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <DatabaseProvider onReady={hideSplash}>
        <AppStack />
      </DatabaseProvider>
    </ThemeProvider>
  );
}

/** Navegação em pilha. Na primeira abertura só as boas-vindas ficam disponíveis. */
function AppStack() {
  const colors = useColors();
  const welcomeDone = useWelcomeDone();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: Typography.heading.fontFamily, color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Protected guard={welcomeDone}>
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
          name="livro/edicoes"
          options={{ presentation: 'modal', title: 'Edições' }}
        />
        <Stack.Screen
          name="livro/novo"
          options={{ presentation: 'modal', title: 'Dados do livro' }}
        />
        <Stack.Screen name="livro/[id]/index" options={{ title: 'Livro' }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="meta" options={{ presentation: 'modal', title: 'Meta de leitura' }} />
        <Stack.Screen
          name="meta-livro"
          options={{ presentation: 'modal', title: 'Meta de um livro' }}
        />
        <Stack.Screen name="citacoes" options={{ title: 'Citações' }} />
        <Stack.Screen name="resumo" options={{ title: 'Resumo do ano' }} />
        <Stack.Screen
          name="livro/[id]/editar"
          options={{ presentation: 'modal', title: 'Editar livro' }}
        />
        <Stack.Screen
          name="livro/[id]/anotacao"
          options={{ presentation: 'modal', title: 'Anotação' }}
        />
        <Stack.Screen
          name="livro/[id]/meta"
          options={{ presentation: 'modal', title: 'Meta de leitura' }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!welcomeDone}>
        <Stack.Screen name="boas-vindas" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}
