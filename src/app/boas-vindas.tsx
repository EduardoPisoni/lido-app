import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { toLocalDateString } from '@/db/dates';
import { saveGoal } from '@/db/goals';
import { onlyDigits } from '@/lib/format';
import { suggestedGoalYear, yearPeriod } from '@/lib/goal-period';
import { finishWelcome } from '@/lib/welcome';
import { Spacing } from '@/theme';

/**
 * Primeira abertura: pede a meta do ano (em dezembro, a do próximo) e o livro atual, para que a primeira
 * leitura possa ser registrada em menos de um minuto. Tudo pode ser pulado.
 */
export default function WelcomeScreen() {
  const today = toLocalDateString(new Date());
  const year = suggestedGoalYear(today);
  const upcoming = yearPeriod(year).startsOn > today;
  const [booksText, setBooksText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string>();

  const finish = (withBook: boolean) => {
    const booksTarget = Number(booksText);
    if (booksText && booksTarget === 0) {
      setError('A meta precisa ser de pelo menos 1 livro. Deixe em branco para pular.');
      return;
    }
    setSubmitted(true);
    if (booksTarget > 0) {
      saveGoal(db, { ...yearPeriod(year), title: null, booksTarget, pagesTarget: null });
    }
    finishWelcome(
      withBook ? { pathname: '/livro/buscar', params: { status: 'reading' } } : undefined,
    );
  };

  return (
    <Screen
      safeAreaTop
      title="Boas-vindas ao Lido"
      subtitle="Registre cada leitura em poucos segundos e veja seu ano de leitura em números.">
      <Card>
        <Text variant="heading">{`Sua meta de ${year}`}</Text>
        <Text color="textSecondary">
          {upcoming
            ? `Quantos livros você quer ler em ${year}? A meta começa em 1º de janeiro e fica guardada em Metas.`
            : 'Quantos livros você quer ler este ano? O progresso aparece em Estatísticas.'}
        </Text>
        <TextField
          label="Livros no ano (opcional)"
          value={booksText}
          onChangeText={(t) => {
            setBooksText(onlyDigits(t));
            setError(undefined);
          }}
          error={error}
          hint="Você pode mudar a meta e o período quando quiser, em Metas."
          keyboardType="number-pad"
          maxLength={4}
        />
      </Card>

      <Card>
        <Text variant="heading">O que você está lendo agora?</Text>
        <Text color="textSecondary">
          Adicione o livro para já registrar sua primeira leitura. Se não achar na busca, dá para
          cadastrar à mão.
        </Text>
        <View style={styles.actions}>
          <Button
            label="Buscar meu livro atual"
            onPress={() => finish(true)}
            disabled={submitted}
          />
          <Button
            label="Começar sem livro"
            variant="secondary"
            onPress={() => finish(false)}
            disabled={submitted}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: Spacing.sm },
});
