# Lido: roadmap curto

Baseado no estado do repositório em 22/12/2026: React Native + Expo, SQLite local,
modelo com books, readings, sessions, goals e notes (anotações e citações), estatísticas com mapa de calor,
sequência, abandono e ritmo por gênero, meta anual, busca no Google Books com Open Library de reserva,
exportação em CSV, backup restaurável, importação do Goodreads, lembrete diário, cronômetro de sessão, citações recentes, resumo do ano compartilhável e dados de exemplo.

A ordem abaixo prioriza confiança nos dados primeiro, depois crescimento e
diferenciação. Cada item indica por que importa, o esforço aproximado e o que
ele exige do modelo atual.

## Agora: confiança

### 1. Backup restaurável (feito)
- Em Ajustes, "Fazer backup" gera um JSON versionado com todas as tabelas e
  "Restaurar backup" substitui os dados do celular pelos do arquivo, depois de
  conferir o arquivo e pedir confirmação.

### 2. Importação do Goodreads (feito)
- Em Ajustes, lê o CSV de "Export Library" e cria livro e leitura com status,
  nota, formato, páginas, ISBN e data de término. Ignora livros que já estão
  na estante. Sessões, data de início e releituras antigas não vêm no arquivo.
- Skoob: ficou de fora. O Skoob não tem exportação oficial da estante; só
  existem scripts de terceiros que leem as páginas do site e quebram quando
  ele muda. Ver "Fora de escopo".

## Depois: diferenciação com o que já existe

### 3. Estatística de abandono e ritmo por gênero (feito)
- Em Estatísticas, "Livros abandonados" mostra quantos a pessoa abandona, em
  que parte do livro costuma parar (em %, não em página, porque os livros têm
  tamanhos diferentes) e os gêneros com mais abandonos.
- "Ritmo por gênero" mostra, nos gêneros mais lidos, páginas por sessão,
  páginas por dia de leitura e dias para terminar um livro (pelo livro do meio,
  não pela média, para um livro esquecido não distorcer).
- Os dois contam todos os anos, não o ano escolhido: num ano só há poucos
  dados por gênero.

### 4. Citações recentes (feito)
- Tela "Citações" com as citações de todos os livros, das mais recentes para
  as mais antigas; tocar numa abre a página do livro.
- Na aba Hoje, "Citação do dia" mostra uma citação por dia, passando por
  todas antes de repetir, para as antigas voltarem a aparecer.
- Sem migração: usa a tabela notes (kind quote) que já existia.

### 5. Resumo do ano compartilhável (feito)
- Em Estatísticas, "Resumo de <ano> para compartilhar" abre a tela "Resumo do
  ano", que gera um PNG de 1080 × 1920 (stories) e abre a folha de
  compartilhamento.
- A imagem traz livros lidos, páginas, horas, dias lendo, até 6 capas,
  melhor mês, maior sequência, gênero mais lido, metas e o favorito do ano (maior
  nota). Abaixo dela, a tela lista as metas que terminam no ano. Sempre nas cores claras da marca, igual em qualquer tema.
- Captura com react-native-view-shot, que já vem no Expo Go.
- Ainda a conferir no aparelho: se tudo cabe no 9:16 e a captura no Android.

## Quando der: conveniência

### 6. Cadastro por código de barras (ISBN)
- Por que: acelera o cadastro de livro físico, que é o caso de uso de quem
  compra em livraria e sebo.
- Como: câmera lê o ISBN e reaproveita a busca existente no Google Books e na
  Open Library.
- Esforço: médio, envolve permissão de câmera e teste em aparelho real.

### 13. Tela que acompanha o dedo ao arrastar entre as abas
- Por que: hoje a aba troca no meio do arrasto, com uma animação curta, mas a
  tela não se move junto com o dedo, como no Instagram.
- Como: trocar a navegação das abas por um paginador, mantendo a barra, o
  cabeçalho e o botão de registrar. Cuidar para não conflitar com a lista de
  capas em Hoje e o mapa de calor em Estatísticas.
- Esforço: médio, mexe na navegação e precisa de teste em aparelho real.

## Ajustes rápidos

Pequenos, sem mudança no banco. Cabem entre um item maior e outro.

### 8. Ritmo por gênero e abandonados no fim de Estatísticas (feito)
- Os dois cartões contam todos os anos, então foram para o final da tela,
  depois de "Dias seguidos de leitura", que também conta todos os anos. O que
  é do ano escolhido fica em cima, junto.

### 9. Mais ícones nos botões (feito)
- Ícones Ionicons em 20 botões, na cor do texto do botão: adicionar e
  registrar (add, o mesmo do botão flutuante), editar e cadastrar
  (create-outline), salvar (checkmark), exportar (share-outline), buscar,
  definir meta, terminei hoje, releitura e lembrete.
- Botões só de navegação ("Ir para a Estante", "Ver todas as citações", "Ver
  menos") seguem sem ícone, para o ícone marcar ações.

### 10. Lembrete da sequência em destaque (feito)
- Em Hoje, o aviso "Leia hoje para manter sua sequência" virou um cartão
  amarelo-claro com borda e brilho amarelos (cores accentSoft e accentGlow;
  no tema escuro, um tom quente escuro com o mesmo brilho).
- O foguinho tremula com Reanimated: a base fica parada e a ponta balança e
  sobe, em duas ondas suaves de ritmos diferentes. Parado com "reduzir
  movimento". Uma versão em SVG com três camadas foi testada e descartada.

### 11. Previsão do livro atual em duas linhas (feito)
- Em "Lendo agora", páginas que faltam e dias no seu ritmo ficam em linhas
  separadas, com ícone de página e de calendário.

### 12. Estante: "Todos" como padrão e selo sempre visível (feito)
- A Estante abre em "Todos". O selo do status (etiqueta na lista, triângulo
  na grade) aparece em qualquer filtro, não só em "Todos".

## Fora de escopo por enquanto

- Importação do Skoob: sem exportação oficial, não há arquivo estável para
  ler. Volta à lista se o Skoob passar a exportar, ou se alguém mandar um
  arquivo gerado por ferramenta de terceiros e valer a pena aceitar esse
  formato específico.
- Conta de usuário e sincronização em nuvem: muda a natureza do app, que hoje
  é local e privado. Só vale se o backup manual se mostrar insuficiente.
- Recomendação de livros por algoritmo: exige catálogo e dados que o app não
  tem. Recomendação simples pelo próprio ritmo pode entrar depois, como
  estatística, não como feed.

## Sugestão de sequência

1. ~~Backup restaurável~~ (feito)
2. ~~Importação do Goodreads~~ (feito)
3. ~~Abandono e ritmo por gênero~~ (feito)
4. ~~Citações recentes~~ (feito)
5. ~~Resumo do ano~~ (feito)
6. Código de barras e empréstimos, na ordem que der vontade
7. ~~Ajustes rápidos (posição dos cartões, ícones, lembrete, previsão e Estante)~~ (feito)
8. Tela que acompanha o dedo entre as abas
