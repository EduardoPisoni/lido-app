import { router } from 'expo-router';

import { Button, Card, Screen, Text } from '@/components/ui';

/**
 * Modal de registro de sessão. O formulário (livro, página final, minutos
 * opcionais, data) é a Semana 3 do plano; por enquanto a tela só existe para a
 * navegação ficar pronta.
 */
export default function RegisterSessionScreen() {
  return (
    <Screen title="Nova sessão">
      <Card>
        <Text>
          Aqui você vai registrar em poucos segundos: livro, página onde parou e, se quiser, os
          minutos de leitura.
        </Text>
        <Text variant="caption" color="textSecondary">
          O formulário chega na Semana 3.
        </Text>
      </Card>
      <Button label="Fechar" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
