import { useState } from 'react';

import { FieldGroup } from '@/components/form';
import { Button, IconButton, MultiChipGroup, TextField } from '@/components/ui';
import { COMMON_GENRES, OTHER_GENRES, toggleGenre } from '@/lib/genres';

/**
 * Gêneros de um livro: os mais comuns em botões, os demais em "Ver mais gêneros" e
 * um campo para escrever um que não esteja na lista.
 */
export function GenreField({
  value,
  onChange,
  typed,
  onChangeTyped,
}: {
  value: string[];
  onChange: (genres: string[]) => void;
  /** Texto do campo "Outro gênero". Fica com o formulário, que o inclui ao salvar. */
  typed: string;
  onChangeTyped: (text: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  // Os que já estavam marcados ao abrir vêm primeiro. A ordem não muda ao tocar.
  const [first] = useState(value);
  const listed = [
    ...new Set([...first, ...COMMON_GENRES, ...(expanded ? OTHER_GENRES : [])]),
  ];
  // Um gênero escrito à mão aparece no fim, já marcado.
  const options = [...new Set([...listed, ...value])];

  const add = () => {
    if (!typed.trim()) return;
    onChange(toggleGenre(value, typed, true));
    onChangeTyped('');
  };

  return (
    <>
      <FieldGroup label="Gêneros (opcional)">
        <MultiChipGroup
          options={options}
          values={value}
          onToggle={(genre) => onChange(toggleGenre(value, genre))}
        />
      </FieldGroup>
      <Button
        label={expanded ? 'Ver menos gêneros' : 'Ver mais gêneros'}
        variant="secondary"
        onPress={() => setExpanded(!expanded)}
      />
      <TextField
        label="Outro gênero (opcional)"
        value={typed}
        onChangeText={onChangeTyped}
        onSubmitEditing={add}
        submitBehavior="submit"
        returnKeyType="done"
        autoCapitalize="sentences"
        maxLength={40}
        accessory={<IconButton icon="add" label="Adicionar gênero" onPress={add} />}
      />
    </>
  );
}
