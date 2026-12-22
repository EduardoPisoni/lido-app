# Lido: roadmap curto

Baseado no estado do repositório em 22/12/2026: React Native + Expo, SQLite local,
modelo com books, readings, sessions, goals e notes (anotações e citações), estatísticas com mapa de calor e
sequência, meta anual, busca no Google Books com Open Library de reserva,
exportação em CSV, lembrete diário, cronômetro de sessão e dados de exemplo.

A ordem abaixo prioriza confiança nos dados primeiro, depois crescimento e
diferenciação. Cada item indica por que importa, o esforço aproximado e o que
ele exige do modelo atual.

## Agora: confiança

### 1. Backup restaurável
- Por que: os dados vivem só no SQLite do celular. Trocar de aparelho, perder
  o celular ou apagar o app apaga anos de histórico. É o maior risco do app hoje.
- Como: exportar um arquivo único com todas as tabelas (JSON versionado) e
  importar esse arquivo restaurando tudo. A exportação em CSV atual continua
  existindo para planilha; o backup é para restaurar.
- Esforço: pequeno a médio. Não exige mudança de schema, só serialização e uma
  tela de importar com confirmação.
- Cuidado: importar deve substituir ou mesclar com regra clara, e validar a
  versão do arquivo antes de tocar no banco.

### 2. Importação de Goodreads e Skoob (CSV)
- Por que: quem já registra leitura em outro lugar não começa do zero. É a
  funcionalidade que mais reduz atrito de adoção.
- Como: ler o CSV exportado, mapear título, autor, ISBN, páginas, status,
  nota e datas para books e readings. Sessões não existem nesses arquivos,
  então o histórico importado entra como leitura com datas, sem sessões.
- Esforço: médio. O mapeamento do Goodreads é conhecido; o do Skoob precisa
  de um arquivo de exemplo para conferir as colunas.
- Cuidado: deduplicar por ISBN quando houver, e mostrar um resumo do que foi
  importado e do que foi ignorado.

## Depois: diferenciação com o que já existe

### 3. Estatística de abandono e ritmo por gênero
- Por que: é o diferencial que quase nenhum app mostra, e o modelo já guarda
  status abandonado, gêneros e sessões. É consulta nova, não migração.
- O que mostrar: gêneros mais abandonados, página média em que abandona,
  páginas por sessão e por dia separadas por gênero, tempo médio para terminar
  um livro de cada gênero.
- Esforço: pequeno a médio, concentrado em stats.ts e na tela de Estatísticas.

### 4. Citações recentes
- Por que: transforma registro em memória. É o que faz a pessoa voltar ao app
  meses depois de terminar o livro.
- Já existe: a tabela notes guarda anotações e citações (kind quote), com
  página opcional, listadas no detalhe do livro e incluídas na exportação.
- Falta: uma seção ou tela com as citações recentes de todos os livros, para
  reler sem abrir livro por livro.
- Esforço: pequeno. É consulta e tela nova, sem migração.

### 5. Resumo do ano compartilhável
- Por que: dezembro é quando todo leitor quer mostrar o ano. Uma imagem com
  livros lidos, páginas, melhor mês, maior sequência e livro favorito faz o
  app se espalhar sozinho.
- Como: gerar uma imagem a partir de uma tela dedicada, com a identidade
  visual atual, e compartilhar pela folha de compartilhamento do sistema.
- Esforço: médio. Depende de biblioteca de captura de tela da view.

## Quando der: conveniência

### 6. Cadastro por código de barras (ISBN)
- Por que: acelera o cadastro de livro físico, que é o caso de uso de quem
  compra em livraria e sebo.
- Como: câmera lê o ISBN e reaproveita a busca existente no Google Books e na
  Open Library.
- Esforço: médio, envolve permissão de câmera e teste em aparelho real.

### 7. Empréstimos
- Por que: todo leitor perde livro emprestado. Registrar para quem, quando e
  se voltou resolve uma dor real e pouco atendida.
- Como: nova tabela loans ligada ao livro, com nome, data de saída e data de
  devolução opcional. Aviso simples de empréstimo antigo.
- Esforço: pequeno a médio, com migração simples.

## Fora de escopo por enquanto

- Conta de usuário e sincronização em nuvem: muda a natureza do app, que hoje
  é local e privado. Só vale se o backup manual se mostrar insuficiente.
- Rede social, seguir amigos, feed: o diferencial do Lido é estatística
  pessoal, não comunidade.
- Recomendação de livros por algoritmo: exige catálogo e dados que o app não
  tem. Recomendação simples pelo próprio ritmo pode entrar depois, como
  estatística, não como feed.

## Sugestão de sequência

1. Backup restaurável
2. Importação Goodreads e Skoob
3. Abandono e ritmo por gênero
4. Citações recentes
5. Resumo do ano, mirando novembro para estar pronto em dezembro
6. Código de barras e empréstimos, na ordem que der vontade
