import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Description, ProgressBar, StatValue, Text } from '@/components/ui';
import type { ReadingDetails } from '@/db/books';
import { formatDateBr } from '@/db/dates';
import type { ExistingSession } from '@/db/session-plan';
import { planBookGoal } from '@/lib/book-goal';
import { formatNumber, formatPages } from '@/lib/format';
import { Spacing } from '@/theme';

/** Meta deste livro: páginas por dia e/ou dias para ler, com o andamento de hoje. */
export function BookGoalCard({
  book,
  sessions,
}: {
  book: ReadingDetails;
  sessions: ExistingSession[];
}) {
  // Um livro que virou audiobook depois não tem como cumprir uma meta em páginas.
  const pagesGoal = book.format === 'audiobook' ? null : book.goalPagesPerDay;
  const hasGoal = pagesGoal !== null || book.goalDays !== null;
  const openForm = () =>
    router.push({ pathname: '/livro/[id]/meta', params: { id: book.readingId } });

  if (!hasGoal) {
    return (
      <Card>
        <Text variant="heading">Meta de leitura</Text>
        <Text color="textSecondary">
          {book.format === 'audiobook'
            ? 'Defina em quantos dias quer terminar este livro.'
            : 'Defina quantas páginas quer ler por dia ou em quantos dias quer terminar este livro.'}
        </Text>
        <Button label="Definir meta" variant="secondary" icon="flag-outline" onPress={openForm} />
      </Card>
    );
  }

  const plan = planBookGoal({ pagesPerDay: pagesGoal, days: book.goalDays }, book, sessions);
  const { deadline, todayTarget, requiredPerDay, pagesToday } = plan;
  // O "~" marca o que foi calculado a partir da meta, e não definido pela pessoa.
  const approx = (value: number, set: boolean) => `${set ? '' : '~'}${formatNumber(value)}`;
  // Com as duas metas, avisa se as páginas por dia não bastam para o prazo.
  const paceTooSlow = pagesGoal !== null && requiredPerDay !== null && requiredPerDay > pagesGoal;

  return (
    <Card>
      <Text variant="heading">Meta de leitura</Text>
      <View style={styles.values}>
        {plan.days !== null ? (
          <View accessible style={styles.value}>
            <StatValue value={approx(plan.days, book.goalDays !== null)} icon="calendar-outline" />
            <Text variant="caption" color="textSecondary">
              {plan.days === 1 ? 'dia para ler' : 'dias para ler'}
            </Text>
          </View>
        ) : null}
        {plan.pagesPerDay !== null ? (
          <View accessible style={styles.value}>
            <StatValue value={approx(plan.pagesPerDay, pagesGoal !== null)} icon="book-outline" />
            <Text variant="caption" color="textSecondary">
              {plan.pagesPerDay === 1 ? 'página por dia' : 'páginas por dia'}
            </Text>
          </View>
        ) : null}
      </View>

      {todayTarget !== null ? (
        <TodayGoal pagesToday={pagesToday} target={todayTarget} />
      ) : null}

      {deadline ? (
        <Text color="textSecondary">
          {deadline.late
            ? `O prazo terminou em ${formatDateBr(deadline.day)}. Você pode definir outro em Editar meta.`
            : `Dia ${formatNumber(deadline.dayNumber)} de ${formatNumber(book.goalDays!)}, até ${formatDateBr(deadline.day)}.`}
        </Text>
      ) : null}
      {paceTooSlow ? (
        <Text color="accentText">
          {`Para terminar no prazo, leia ${formatPages(requiredPerDay)} por dia.`}
        </Text>
      ) : null}
      {book.status === 'want_to_read' ? (
        <Description>A meta começa a contar quando você começar a ler.</Description>
      ) : null}

      <Button label="Editar meta" variant="secondary" icon="flag-outline" onPress={openForm} />
    </Card>
  );
}

/** Barra da meta de hoje de um livro: páginas lidas hoje e quantas são a meta. */
export function TodayGoal({ pagesToday, target }: { pagesToday: number; target: number }) {
  const reached = pagesToday >= target;
  return (
    <View style={styles.today}>
      <ProgressBar goal value={pagesToday / target} />
      <Text variant="caption" color={reached ? 'accentText' : 'textSecondary'}>
        {reached ? (
          `Meta de hoje alcançada! ${formatPages(pagesToday)}.`
        ) : (
          <>
            {'Meta de hoje: '}
            <Text variant="captionStrong">{formatNumber(pagesToday)}</Text>
            {` de ${formatPages(target)}`}
          </>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  values: { flexDirection: 'row', gap: Spacing.md },
  value: { flex: 1, gap: Spacing.xs },
  today: { gap: Spacing.xs },
});
