import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Card, Divider, IconButton, Text } from '@/components/ui';
import { db } from '@/db/client';
import { formatDateBr, formatDayShort, formatMonth, toLocalDateString } from '@/db/dates';
import { LOCATION_OPTIONS } from '@/db/labels';
import { sessionDay, type ExistingSession } from '@/db/session-plan';
import { deleteSession } from '@/db/sessions';
import { formatMinutes, formatNumber, formatPages } from '@/lib/format';
import { Spacing } from '@/theme';

/** Sessões mostradas antes de "Ver todas". */
const RECENT_SESSIONS = 5;

/** Sessões de uma leitura, da mais recente para a mais antiga e separadas por mês. */
export function SessionHistory({ sessions }: { sessions: ExistingSession[] }) {
  const [showAll, setShowAll] = useState(false);
  const newestFirst = [...sessions].reverse();
  const shown = showAll ? newestFirst : newestFirst.slice(0, RECENT_SESSIONS);
  const today = toLocalDateString(new Date());

  return (
    <Card>
      <Text variant="heading">Sessões</Text>
      {shown.map((session, i) => {
        const month = sessionDay(session).slice(0, 7);
        const newMonth = i === 0 || sessionDay(shown[i - 1]).slice(0, 7) !== month;
        return (
          <View key={session.id} style={styles.item}>
            {newMonth ? (
              <Text
                variant="captionStrong"
                color="textSecondary"
                accessibilityRole="header"
                style={i > 0 && styles.nextMonth}>
                {formatMonth(month)}
              </Text>
            ) : (
              <Divider />
            )}
            {/* Só a última sai: as páginas de cada sessão dependem de onde a anterior parou. */}
            <SessionRow session={session} today={today} deletable={i === 0} />
          </View>
        );
      })}
      {sessions.length > RECENT_SESSIONS ? (
        <Button
          label={showAll ? 'Ver menos' : `Ver todas as ${formatNumber(sessions.length)} sessões`}
          variant="secondary"
          onPress={() => setShowAll(!showAll)}
        />
      ) : null}
    </Card>
  );
}

/** O dia e o quanto foi lido em destaque; embaixo, o intervalo, a duração e o local. */
function SessionRow({
  session,
  today,
  deletable,
}: {
  session: ExistingSession;
  today: string;
  deletable: boolean;
}) {
  const { startPage, endPage, durationMin } = session;
  const duration = durationMin ? formatMinutes(durationMin) : null;
  // Audiobooks não têm página: a duração fica no lugar delas.
  const amount = endPage === null ? duration : formatPages(endPage - (startPage ?? 0));
  const details = [
    endPage === null ? null : `p. ${formatNumber(startPage ?? 0)} → ${formatNumber(endPage)}`,
    endPage === null ? null : duration,
    placeLabel(session),
  ].filter(Boolean);

  return (
    <View style={styles.session}>
      {/* O leitor de tela lê a sessão inteira aqui, de uma vez. */}
      <View
        accessible
        accessibilityLabel={[amount, describeSession(session)].filter(Boolean).join(' · ')}
        style={styles.line}>
        <Text variant="bodyStrong" style={styles.fill}>
          {formatDayShort(sessionDay(session), today)}
        </Text>
        {amount ? <Text variant="bodyStrong">{amount}</Text> : null}
      </View>
      {details.length > 0 || deletable ? (
        <View style={styles.line}>
          <Text
            variant="caption"
            color="textSecondary"
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={styles.fill}>
            {details.join(' · ')}
          </Text>
          {deletable ? (
            <IconButton
              small
              icon="trash-outline"
              label="Excluir última sessão"
              onPress={() => confirmDeleteSession(session)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function placeLabel(session: ExistingSession): string | undefined {
  return (
    session.customLocation ?? LOCATION_OPTIONS.find((l) => l.value === session.location)?.label
  );
}

/** A sessão por extenso, para o leitor de tela e a confirmação de excluir. */
function describeSession(session: ExistingSession): string {
  return [
    formatDateBr(sessionDay(session)),
    session.endPage !== null ? `da página ${session.startPage ?? 0} à ${session.endPage}` : null,
    session.durationMin ? formatMinutes(session.durationMin) : null,
    placeLabel(session),
  ]
    .filter(Boolean)
    .join(' · ');
}

function confirmDeleteSession(session: ExistingSession) {
  Alert.alert('Excluir a última sessão?', `${describeSession(session)}.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => deleteSession(db, session.id) },
  ]);
}

const styles = StyleSheet.create({
  item: { gap: Spacing.sm },
  nextMonth: { marginTop: Spacing.sm },
  session: { gap: Spacing.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  fill: { flex: 1 },
});
