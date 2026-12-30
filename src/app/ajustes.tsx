import { Alert, Linking, StyleSheet } from 'react-native';

import { FormScreen } from '@/components/form';
import {
  BackupCard,
  ExportCard,
  ImportCard,
  LocationsCard,
  ReminderCard,
  ThemeCard,
} from '@/components/settings-cards';
import { Accordion, Button, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { getCustomLocations } from '@/db/locations';
import { clearAllData, seedSampleData } from '@/db/seed';
import { useDbQuery } from '@/db/use-db-query';
import { appVersionLabel } from '@/lib/app-version';
import { resetNewYear } from '@/lib/new-year';
import { resetWelcome } from '@/lib/welcome';

/** Endereço também informado no Play Console. */
const PRIVACY_POLICY_URL =
  'https://github.com/EduardoPisoni/lido-app/blob/main/docs/privacidade.md';

export default function SettingsScreen() {
  const hasLocations = useDbQuery((db) => getCustomLocations(db).length > 0);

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

  const openPrivacyPolicy = () => {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() =>
      Alert.alert('Não foi possível abrir a página', PRIVACY_POLICY_URL),
    );
  };

  return (
    <FormScreen>
      <SectionTitle title="Tema" icon="contrast-outline" />
      <ThemeCard />

      <SectionTitle title="Notificações" icon="notifications-outline" />
      <ReminderCard />

      {/* Sem locais criados, o cartão não aparece e a seção ficaria vazia. */}
      {hasLocations ? (
        <>
          <SectionTitle title="Leitura" icon="book-outline" />
          <LocationsCard />
        </>
      ) : null}

      <SectionTitle title="Backup e dados" icon="server-outline" />
      <BackupCard />
      <ImportCard />
      <ExportCard />
      <Accordion title="Dados" summary="Tudo fica salvo só neste celular.">
        <Text color="textSecondary">
          Ao buscar um livro, só o texto da busca é enviado ao Google Books ou à Open Library. Ao
          abrir, o app consulta o Expo para receber atualizações, sem enviar seu histórico. Os dados
          de exemplo servem para testar as estatísticas antes de você ter seu próprio histórico.
        </Text>
        <Button label="Política de privacidade" variant="secondary" onPress={openPrivacyPolicy} />
        <Button label="Carregar dados de exemplo" variant="secondary" onPress={confirmSample} />
        <Button
          label="Apagar todos os dados"
          variant="danger"
          icon="trash-outline"
          onPress={confirmClear}
        />
        {__DEV__ ? (
          <>
            <Button label="Ver boas-vindas de novo" variant="secondary" onPress={resetWelcome} />
            <Button
              label="Ver card de ano novo de novo"
              variant="secondary"
              onPress={resetNewYear}
            />
          </>
        ) : null}
      </Accordion>

      {/* Dá para selecionar e copiar, para mandar junto ao relatar um problema. */}
      <Text variant="caption" color="textSecondary" selectable style={styles.version}>
        {appVersionLabel()}
      </Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  version: { textAlign: 'center' },
});
