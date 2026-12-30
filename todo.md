# Todo

Em ordem de prioridade.

## 1. Lembrete de leitura
- [ ] Confirmar no Android, por alguns dias, que o lembrete chega todas as vezes (em teste)
  - Se falhar ou atrasar, pedir a permissão de alarme exato (`SCHEDULE_EXACT_ALARM`, exige um build novo) e orientar a tirar o app da economia de bateria

## 2. Botões
- [x] Mostrar quando um botão está bloqueado ou carregando
  - O `Button` (`src/components/ui.tsx`) já aceita `disabled`, mas não muda de aparência
- [x] Bloquear os botões durante a ação em todas as telas
  - Backup, importar, exportar, busca, salvar livro e salvar leitura já bloqueiam
  - Falta "Salvar meta" (`src/app/meta.tsx`), em que um toque duplo pode criar duas metas; conferir também as outras telas

## 3. Ajustes rápidos

### Estrelas
- [x] Exibir as estrelas restantes de uma nota preenchidas em cinza claro
  - Exemplo: uma nota 4 de 5 tem 1 estrela cinza no final
  - No tema escuro, usar um cinza escuro, para a estrela vazia não parecer preenchida

### Ícones
- [x] Trocar os ícones dos botões de "criar" e "adicionar" de acordo com o contexto, deixando o `+` só para registrar leitura
  - Sugestão: manter o `+` nos botões pequenos ao lado dos campos de gênero e de local

### Hoje
- [x] Exibir uma mensagem no card de dias seguidos quando o usuário está na sua maior sequência
  - O cálculo já existe em `longestStreak` (`src/db/stats-math.ts`)
  - Sugestão: só a partir de 3 dias, porque no começo toda sequência é a maior

## 4. Configurações
- [x] Separar as configurações em seções, com um pequeno título e ícone
  - Tema
  - Notificações: lembrete diário
  - Leitura: locais de leitura
  - Backup e dados: backup, importar do Goodreads, exportar em CSV e dados
- [x] Adicionar a configuração de tema claro/escuro
  - Sugestão: três opções, Sistema (padrão), Claro e Escuro, para não perder o comportamento atual de seguir o celular
- [x] Trocar tema está com delay
  - Primeiro a sessão atualiza e depois o app inteiro

## 5. Separador de anos na Estante
- [x] Mostrar o separador de anos também em "Todos"
  - Hoje ele só aparece em "Lidos", na ordem "Mais recentes"
  - Sugestão: "Lendo" e "Quero ler" no topo, e os demais agrupados pelo ano de término
- [x] Permitir "ligar/desligar" esse separador

## 6. Metas
- [x] Metas expiradas devem ter o progresso em cinza e não em verde para indicar que não terá continuidade

## 7. Lista de sessões
- [x] Melhorar visualização da lista de sessões (na página do livro)
  - Duas linhas por sessão: o dia e o total de páginas em destaque; intervalo, duração e local menores. Em audiobooks, a duração no lugar das páginas
  - Linha fina entre as sessões
  - Agrupar por mês
  - Data como "Hoje", "Ontem" ou "Seg, 28"
  - Lixeira pequena na sessão mais recente, no lugar do botão "Excluir última sessão"