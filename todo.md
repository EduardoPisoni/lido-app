# Todo

Em ordem de prioridade.

## 1. Crash nas boas-vindas
- [ ] Adicionar um livro à estante pelas boas-vindas quebra o app e ele fecha sozinho
  - Pegar o log do aparelho com `adb logcat` para achar a causa
  - Suspeita, a confirmar: a navegação. A busca abre assim que as abas são montadas, e salvar chama `dismissTo('/estante')` (`src/app/livro/novo.tsx`)

## 2. Meta do próximo ano
- [ ] Adicionar a opção "Próximo ano" ao criar uma meta
  - "Este ano" já vai de 01/01 a 31/12, mas no fim de dezembro cria uma meta para um ano que está acabando
- [ ] Nas boas-vindas, sugerir a meta do próximo ano quando for dezembro

## 3. Lembrete de leitura
- [ ] Agendei um horário, mas não notificou todas as vezes
  - Reagendar a cada abertura do app: hoje só agenda ao ativar o lembrete (`src/lib/reminder.ts`)
  - Se continuar falhando, investigar a economia de bateria e os alarmes exatos do Android (a permissão exige um build novo)

## 4. Ajustes rápidos

### Estante
- [ ] Exibir em grade por padrão
- [ ] Mostrar as estrelas dos livros lidos no local onde hoje fica a barra de progresso
- [ ] Ordenar livros por quantidade de estrelas

### Estatísticas
- [ ] Mostrar o autor mais lido e incluir na retrospectiva
- [ ] Deixar mais claro o texto da comparação entre anos
  - Manter o cálculo atual, de 01/01 até o mesmo dia nos dois anos. Comparar com o ano anterior fechado mostraria queda quase o ano todo

### Todas as páginas
- [ ] Remover os subtítulos das abas, que repetem o conteúdo da página
  - Em Estatísticas, manter o ano visível: com um só ano de dados, ele só aparece no subtítulo

## 5. Cadastro e busca de livros
- [ ] Permitir escolher o gênero no cadastro e na edição
  - Vale para todos os livros: os da Open Library também chegam sem gênero
- [ ] Avisar quando a busca não encontra exatamente o livro, em vez de só listar livros aleatórios
  - Mostrar "Não achamos exatamente isso", os resultados parecidos abaixo e o cadastro manual em destaque
  - Não esconder os parecidos: o livro certo pode estar com outro título, como numa tradução

## 6. Meta de um livro pela página Metas
- [ ] Criar a meta de um livro específico em Metas, e não só na tela do livro
  - A tela da meta já existe; falta escolher o livro
- [ ] Aceitar "ler até a data X", além de páginas por dia e dias para ler

## 7. Itens que mudam o banco
Fazer juntos, numa migração só, e incluir os campos novos no backup.

- [ ] Salvar a propriedade do livro: do usuário, emprestado, de biblioteca ou outra
  - Alinhar com "empréstimos", do `roadmap.md`
- [ ] Escolher uma cor para a capa dos livros sem capa
  - Sugestão: um grupo pré-definido de cores
- [ ] Criar os próprios locais de leitura, ex.: "na piscina", "na casa dos meus pais"

## A decidir
- [ ] Remover a retrospectiva de 2026?
  - Sugestão: manter. Ela só aparece em dezembro e janeiro, e some para quem não tem dados do ano
