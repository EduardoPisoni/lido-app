import { useState } from 'react';

import { FieldGroup } from '@/components/form';
import { ChipGroup, IconButton, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { LOCATION_OPTIONS } from '@/db/labels';
import { findOrCreateLocation, getCustomLocations, type Place } from '@/db/locations';
import { useDbQuery } from '@/db/use-db-query';

export const NO_PLACE: Place = { location: null, locationId: null };

const NEW = 'new';
const customKey = (id: number) => `custom:${id}`;

/** Onde a pessoa leu: os locais fixos, os que ela criou e "Novo local". */
export function LocationField({
  value,
  onChange,
  typed,
  onChangeTyped,
}: {
  value: Place;
  onChange: (place: Place) => void;
  /** Nome do local novo. Fica com o formulário, que o cria ao salvar. */
  typed: string;
  onChangeTyped: (text: string) => void;
}) {
  const custom = useDbQuery((db) => getCustomLocations(db));
  const [creating, setCreating] = useState(false);
  const options = [
    ...LOCATION_OPTIONS,
    ...custom.map(({ id, name }) => ({ value: customKey(id), label: name })),
    { value: NEW, label: '+ Novo local' },
  ];
  const selected = value.locationId !== null ? customKey(value.locationId) : value.location;

  const choose = (key: string) => {
    if (key === NEW) {
      setCreating(true);
      onChange(NO_PLACE);
      return;
    }
    setCreating(false);
    onChangeTyped('');
    // Tocar de novo no lugar marcado desmarca.
    if (key === selected) return onChange(NO_PLACE);
    const fixed = LOCATION_OPTIONS.find((option) => option.value === key);
    onChange(
      fixed
        ? { location: fixed.value, locationId: null }
        : { location: null, locationId: custom.find(({ id }) => customKey(id) === key)?.id ?? null },
    );
  };

  const add = () => {
    const place = findOrCreateLocation(db, typed);
    if (!place) return;
    onChange(place);
    onChangeTyped('');
    setCreating(false);
  };

  return (
    <>
      <FieldGroup label="Onde leu (opcional)">
        <ChipGroup options={options} value={creating ? NEW : selected} onChange={choose} />
      </FieldGroup>
      {creating ? (
        <TextField
          label="Nome do local"
          value={typed}
          onChangeText={onChangeTyped}
          onSubmitEditing={add}
          placeholder="Na piscina"
          hint="Fica guardado para as próximas leituras. Dá para excluir em Ajustes."
          returnKeyType="done"
          autoCapitalize="sentences"
          maxLength={40}
          autoFocus
          accessory={<IconButton icon="add" label="Adicionar local" onPress={add} />}
        />
      ) : null}
    </>
  );
}
