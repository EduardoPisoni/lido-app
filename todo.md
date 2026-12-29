# Todo

Em ordem de prioridade.

## 1. Crash nas boas-vindas
- [x] Adicionar um livro à estante pelas boas-vindas quebra o app e ele fecha sozinho
  - Causa: o React Compiler fazia o app abrir uma tela nula ao tocar em "Buscar meu livro atual". Corrigido em `src/lib/welcome.ts`
- [ ] Confirmar a correção no Android, com um build novo e o app recém-instalado

## 2. Meta do próximo ano
- [x] Adicionar a opção "Próximo ano" ao criar uma meta
  - "Este ano" já vai de 01/01 a 31/12, mas no fim de dezembro cria uma meta para um ano que está acabando
- [x] Nas boas-vindas, sugerir a meta do próximo ano quando for dezembro

## 3. Lembrete de leitura
- [x] Reagendar a cada abertura do app (`src/lib/reminder.ts`)
  - O Android apaga os alarmes quando força a parada do app, e antes nada os recriava
- [ ] Confirmar no Android, por alguns dias, que o lembrete chega todas as vezes
  - Se ainda falhar ou atrasar, pedir a permissão de alarme exato (`SCHEDULE_EXACT_ALARM`, exige um build novo) e orientar a tirar o app da economia de bateria

## 4. Ajustes rápidos

### Estante
- [x] Exibir em grade por padrão
- [x] Mostrar as estrelas dos livros lidos no local onde hoje fica a barra de progresso
- [x] Ordenar livros por quantidade de estrelas

### Estatísticas
- [x] Mostrar o autor mais lido e incluir na retrospectiva
- [x] Deixar mais claro o texto da comparação entre anos
  - Manter o cálculo atual, de 01/01 até o mesmo dia nos dois anos. Comparar com o ano anterior fechado mostraria queda quase o ano todo

### Todas as páginas
- [x] Remover os subtítulos das abas, que repetem o conteúdo da página
  - Em Estatísticas, manter o ano visível: com um só ano de dados, ele só aparece no subtítulo

## 5. Cadastro e busca de livros
- [x] Permitir escolher o gênero no cadastro e na edição
  - Vale para todos os livros: os da Open Library também chegam sem gênero
- [x] Avisar quando a busca não encontra exatamente o livro, em vez de só listar livros aleatórios
  - Mostrar "Não achamos exatamente isso", os resultados parecidos abaixo e o cadastro manual em destaque
  - Não esconder os parecidos: o livro certo pode estar com outro título, como numa tradução

## 6. Meta de um livro pela página Metas
- [x] Criar a meta de um livro específico em Metas, e não só na tela do livro
  - A tela da meta já existe; falta escolher o livro
- [x] Aceitar "ler até a data X", além de páginas por dia e dias para ler

## 7. Itens que mudam o banco
Fazer juntos, numa migração só, e incluir os campos novos no backup.

- [ ] Salvar a propriedade do livro: do usuário, emprestado, de biblioteca ou outra
- [ ] Escolher uma cor para a capa dos livros sem capa
  - Sugestão: um grupo pré-definido de cores
- [ ] Criar os próprios locais de leitura, ex.: "na piscina", "na casa dos meus pais"
