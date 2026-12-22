import { useState } from 'react';

import { DateField, FieldGroup, FormScreen, dateError } from '@/components/form';
import { Button, ChipGroup, TextField } from '@/components/ui';
import type { BookInput } from '@/db/books';
import { formatDateBr, parseDateBr, toLocalDateString } from '@/db/dates';
import { FORMAT_LABELS, STATUS_OPTIONS } from '@/db/labels';
import { BOOK_FORMATS, type BookFormat, type ReadingStatus } from '@/db/schema';
import { onlyDigits } from '@/lib/format';

const FORMAT_OPTIONS = BOOK_FORMATS.map((value) => ({ value, label: FORMAT_LABELS[value] }));

/**
 * Data de início sugerida no cadastro. Só "lendo" sugere hoje: um livro já
 * terminado costuma ser antigo, e sugerir hoje o contaria no ano errado.
 */
function defaultStart(status: ReadingStatus): string {
  return status === 'reading' ? formatDateBr(toLocalDateString(new Date())) : '';
}

type Errors = { title?: string; pages?: string; started?: string; finished?: string };

type BookFormProps = {
  /** Livro a editar. Sem ele, o formulário é de cadastro. */
  book?: BookInput & { currentPage: number };
  /** Dados vindos da busca, para começar o cadastro preenchido. */
  prefill?: Pick<BookInput, 'title' | 'authors' | 'totalPages'>;
  /** Status marcado ao abrir o cadastro. */
  initialStatus?: ReadingStatus;
  submitLabel: string;
  onSubmit: (input: BookInput) => void;
};

/** Formulário de livro, usado no cadastro e na edição. */
export function BookForm({
  book,
  prefill,
  initialStatus = 'want_to_read',
  submitLabel,
  onSubmit,
}: BookFormProps) {
  const editing = book !== undefined;
  const initial = book ?? prefill;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [authors, setAuthors] = useState(initial?.authors.join(', ') ?? '');
  const [pages, setPages] = useState(initial?.totalPages ? String(initial.totalPages) : '');
  const [format, setFormat] = useState<BookFormat>(book?.format ?? 'physical');
  const [status, setStatus] = useState<ReadingStatus>(book?.status ?? initialStatus);
  const [started, setStarted] = useState(() => {
    if (!book) return defaultStart(initialStatus);
    return book.startedOn ? formatDateBr(book.startedOn) : '';
  });
  const [finished, setFinished] = useState(book?.finishedOn ? formatDateBr(book.finishedOn) : '');
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  const isAudio = format === 'audiobook';
  const hasFinished = status === 'read' || status === 'abandoned';
  // No cadastro de um livro já terminado, pedir só a data de término deixa o formulário mais curto.
  const hasStarted = status === 'reading' || (editing && hasFinished);

  const changeStatus = (next: ReadingStatus) => {
    setStatus(next);
    setStarted(defaultStart(next));
    setFinished('');
    setErrors((e) => ({ ...e, started: undefined, finished: undefined }));
  };

  const submit = () => {
    const totalPages = !isAudio && pages ? Number(pages) : null;
    const startedOn = hasStarted ? parseDateBr(started) : null;
    const finishedOn = hasFinished ? parseDateBr(finished) : null;

    const found: Errors = {};
    if (!title.trim()) found.title = 'Informe o título.';
    if (totalPages === 0) {
      found.pages = 'O total de páginas precisa ser maior que zero.';
    } else if (book && totalPages !== null && totalPages < book.currentPage) {
      found.pages = `Você já registrou leitura até a página ${book.currentPage}.`;
    }
    if (hasStarted) found.started = dateError(started);
    if (hasFinished) found.finished = dateError(finished);
    if (startedOn && finishedOn && !found.finished && finishedOn < startedOn) {
      found.finished = 'O término não pode ser antes do início.';
    }
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    // Evita salvar duas vezes com um toque repetido enquanto o modal fecha.
    setSubmitted(true);
    onSubmit({
      title: title.trim(),
      authors: authors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      totalPages,
      format,
      status,
      startedOn,
      finishedOn,
    });
  };

  return (
    <FormScreen>
      <TextField
        label="Título"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        autoCapitalize="sentences"
      />
      <TextField
        label="Autores (opcional)"
        value={authors}
        onChangeText={setAuthors}
        hint="Separe com vírgula se houver mais de um."
        autoCapitalize="words"
        autoCorrect={false}
      />
      <FieldGroup label="Formato">
        <ChipGroup options={FORMAT_OPTIONS} value={format} onChange={setFormat} />
      </FieldGroup>
      {isAudio ? null : (
        <TextField
          label="Total de páginas (opcional)"
          value={pages}
          onChangeText={(t) => setPages(onlyDigits(t))}
          error={errors.pages}
          hint="Usado para mostrar seu progresso."
          keyboardType="number-pad"
          maxLength={5}
        />
      )}
      {/* Na edição, o status é trocado na tela de detalhes. */}
      {editing ? null : (
        <FieldGroup label="Status">
          <ChipGroup options={STATUS_OPTIONS} value={status} onChange={changeStatus} />
        </FieldGroup>
      )}
      {hasStarted ? (
        <DateField
          label="Começou em (opcional)"
          value={started}
          onChange={setStarted}
          error={errors.started}
        />
      ) : null}
      {hasFinished ? (
        <DateField
          label={status === 'read' ? 'Terminou em (opcional)' : 'Abandonou em (opcional)'}
          value={finished}
          onChange={setFinished}
          error={errors.finished}
          hint={
            status === 'read'
              ? 'Sem a data, o livro não entra na contagem de lidos do ano.'
              : undefined
          }
        />
      ) : null}
      <Button label={submitLabel} icon="checkmark" onPress={submit} disabled={submitted} />
    </FormScreen>
  );
}
