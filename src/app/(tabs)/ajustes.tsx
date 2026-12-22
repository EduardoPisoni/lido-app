import { Alert } from 'react-native';

import { BackupCard, ExportCard, GoalCard, ImportCard, ReminderCard } from '@/components/settings-cards';
import { Accordion, Button, Screen, Text } from '@/components/ui';
import { db } from '@/db/client';
import { clearAllData, seedSampleData } from '@/db/seed';
import { resetWelcome } from '@/lib/welcome';

export default function SettingsScreen() {
  const confirmClear = () =>
    Alert.alert('Apagar todos os dados?', 'Livros, leituras, sessões, anotações e metas serão apagados.', [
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
      <GoalCard />
      <ReminderCard />
      <BackupCard />
      <ImportCard />
      <ExportCard />
      <Accordion title="Dados" summary="Tudo fica salvo só neste celular.">
        <Text color="textSecondary">
          Ao buscar um livro, só o texto da busca é enviado ao Google Books ou à Open Library. Os
          dados de exemplo servem para testar as estatísticas antes de você ter seu próprio
          histórico.
        </Text>
        <Button label="Carregar dados de exemplo" variant="secondary" onPress={confirmSample} />
        <Button
          label="Apagar todos os dados"
          variant="danger"
          icon="trash-outline"
          onPress={confirmClear}
        />
        {__DEV__ ? (
          <Button label="Ver boas-vindas de novo" variant="secondary" onPress={resetWelcome} />
        ) : null}
      </Accordion>
    </Screen>
  );
}
