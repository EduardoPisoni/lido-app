import { Alert } from 'react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { db } from '@/db/client';
import { clearAllData, seedSampleData } from '@/db/seed';

export default function SettingsScreen() {
  const confirmClear = () =>
    Alert.alert('Apagar todos os dados?', 'Livros, leituras, sessões e metas serão apagados.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => clearAllData(db) },
    ]);

  const confirmSample = () =>
    Alert.alert(
      'Carregar dados de exemplo?',
      'Os dados atuais serão substituídos por um ano de leituras fictícias.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Carregar',
          onPress: () => {
            clearAllData(db);
            seedSampleData(db);
          },
        },
      ],
    );

  return (
    <Screen title="Ajustes" subtitle="Meta anual, lembrete e seus dados">
      <Card>
        <Text variant="heading">Dados</Text>
        <Text color="textSecondary">
          Tudo fica salvo só neste celular. Ao buscar um livro, só o texto da busca é enviado ao
          Google Books ou à Open Library. Os dados de exemplo servem para testar as estatísticas
          antes de você ter seu próprio histórico.
        </Text>
        <Button label="Carregar dados de exemplo" variant="secondary" onPress={confirmSample} />
        <Button label="Apagar todos os dados" variant="secondary" onPress={confirmClear} />
      </Card>
      <Text variant="caption" color="textSecondary">
        Em breve: meta anual, lembrete diário e exportação em CSV (Semana 6).
      </Text>
    </Screen>
  );
}
