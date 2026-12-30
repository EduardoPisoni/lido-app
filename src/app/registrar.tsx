import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FieldGroup, FormScreen } from '@/components/form';
import { SessionForm } from '@/components/session-form';
import { Button, ChipGroup, Text } from '@/components/ui';
import { db } from '@/db/client';
import { getActiveReadings, registerSession } from '@/db/sessions';
import { useDbQuery } from '@/db/use-db-query';

/** Modal de registro de sessão. Abre no livro lido mais recentemente. */
export default function RegisterSessionScreen() {
  const params = useLocalSearchParams<{ leitura?: string }>();
  const readings = useDbQuery((db) => getActiveReadings(db));
  const [selectedId, setSelectedId] = useState(params.leitura);
  const reading = readings.find((r) => String(r.readingId) === selectedId) ?? readings[0];

  if (!reading) return <NoActiveReading />;

  return (
    <FormScreen>
      {readings.length > 1 ? (
        <FieldGroup label="Livro">
          <ChipGroup
            options={readings.map((r) => ({ value: String(r.readingId), label: r.title }))}
            value={String(reading.readingId)}
            onChange={setSelectedId}
          />
        </FieldGroup>
      ) : (
        <Text variant="heading">{reading.title}</Text>
      )}
      <SessionForm
        // Trocar de livro recomeça o formulário: as páginas de um não servem para o outro.
        key={reading.readingId}
        reading={reading}
        onSubmit={(input) => {
          registerSession(db, input);
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
    </FormScreen>
  );
}

function NoActiveReading() {
  return (
    <FormScreen>
      <Text color="textSecondary">
        Você não tem nenhum livro em leitura. Adicione um livro ou mude o status de um que já está
        na Estante para &quot;Lendo&quot;.
      </Text>
      <Button
        label="Adicionar livro"
        icon="book-outline"
        onPress={() => router.replace({ pathname: '/livro/buscar', params: { status: 'reading' } })}
      />
      <Button
        label="Ir para a Estante"
        variant="secondary"
        onPress={() => router.dismissTo('/estante')}
      />
    </FormScreen>
  );
}
