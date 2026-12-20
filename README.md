# Lido

App de controle de leitura focado em estatísticas: você registra cada sessão de leitura em poucos segundos e o Lido mostra quantos livros leu no ano, em que dias mais lê, sua sequência de dias lendo e mais.

Feito com React Native + Expo (TypeScript), Expo Router e SQLite local (sem servidor). Os dados ficam só no celular.

## Como rodar o app no seu celular (Expo Go)

Você precisa de um computador e de um celular (Android ou iPhone) **na mesma rede Wi-Fi**.

### 1. Prepare o computador (só na primeira vez)

1. Instale o **Node.js** versão 20 ou mais nova: baixe a versão "LTS" em https://nodejs.org e instale normalmente.
2. Instale o **Git**: https://git-scm.com/downloads
3. Abra o terminal (no Windows, o "Prompt de Comando" ou "PowerShell"; no Mac, o "Terminal") e baixe o projeto:

   ```bash
   git clone https://github.com/EduardoPisoni/lido-app.git
   cd lido-app
   ```

4. Instale as dependências do projeto (demora alguns minutos):

   ```bash
   npm install
   ```

### 2. Prepare o celular (só na primeira vez)

Instale o app **Expo Go**:

- Android: procure "Expo Go" na Play Store.
- iPhone: procure "Expo Go" na App Store.

### 3. Rode o app

1. No terminal, dentro da pasta `lido-app`, rode:

   ```bash
   npm start
   ```

2. Vai aparecer um **QR code** no terminal.
3. Abra o QR code no celular:
   - **Android:** abra o Expo Go e toque em "Scan QR code".
   - **iPhone:** abra a câmera normal do iPhone, aponte para o QR code e toque no aviso que aparecer.
4. O Lido abre no celular. Na primeira vez pode levar até um minuto.

Enquanto o `npm start` estiver rodando, qualquer mudança que você salvar no código aparece no celular na hora. Para parar, aperte `Ctrl + C` no terminal.

### Se não conectar

- Confira se o computador e o celular estão na mesma rede Wi-Fi.
- Redes de empresa ou faculdade às vezes bloqueiam a conexão. Pare o app (`Ctrl + C`) e rode `npx expo start --tunnel`. Esse modo funciona mesmo em redes diferentes (é um pouco mais lento).
- Se o Expo Go disser que a versão do SDK não é compatível, atualize o Expo Go na loja de apps.
- Para recomeçar do zero, sacuda o celular para abrir o menu do Expo e toque em "Reload".

## Dados de exemplo

Na primeira vez que o app abre em modo de desenvolvimento, ele cria **um ano de leituras fictícias** (cerca de 20 livros e algumas centenas de sessões), para você ver as estatísticas funcionando antes de ter seu próprio histórico.

Na aba **Ajustes** você pode apagar tudo ou carregar os exemplos de novo.

## Busca de livros

A busca usa o **Google Books** e, se ele falhar ou não achar nada, a **Open Library**. Funciona sem configurar nada, mas o Google limita o número de buscas sem chave. Se começar a cair sempre na Open Library, crie uma chave gratuita no [Google Cloud Console](https://console.cloud.google.com/apis/library/books.googleapis.com) e coloque num arquivo `.env.local` na raiz do projeto (ele não vai para o Git):

```
EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=sua-chave
```

Ao adicionar um livro como **"Já li"**, ele entra sem data de conclusão e não conta em nenhum ano (é histórico antigo). Se você terminou agora, abra o livro e toque em **"Terminei hoje"**.

## Estrutura do projeto

```
src/
  app/                 Telas (cada arquivo é uma rota do Expo Router)
    _layout.tsx        Raiz: fontes, tema, banco e navegação em pilha
    registrar.tsx      Modal "Registrar leitura"
    buscar.tsx         Modal "Adicionar livro" (busca por título, autor ou ISBN)
    cadastrar.tsx      Cadastro manual, quando a busca não acha o livro
    livro/[id].tsx     Tela do livro: status, progresso, releitura e remoção
    (tabs)/            As quatro abas: Hoje, Estante, Estatísticas e Ajustes
  components/          Componentes visuais (botão, cartão, textos...)
  db/
    schema.ts          Modelo de dados: books, readings, sessions, goals
    client.ts          Conexão com o SQLite
    provider.tsx       Aplica as migrações e cria os dados de exemplo
    seed.ts            Gerador dos dados de exemplo
    books.ts           Estante: lista, detalhes, cadastro, edição e exclusão
    sessions.ts        Registro de sessões de leitura
    session-plan.ts    Regras de página e horário de uma sessão nova
    stats.ts           Consultas de estatística
    library.ts         Estante: adicionar, listar, mudar status e remover livros
    use-db-query.ts    Hook que atualiza a tela quando os dados mudam
  lib/
    book-search.ts     Busca no Google Books, com a Open Library como reserva
  theme/               Cores (claro e escuro), fontes e espaçamentos
drizzle/               Migrações do banco (geradas automaticamente)
```

### Modelo de dados

| Tabela     | O que guarda                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `books`    | O catálogo: título, autores, ISBN, total de páginas, capa, gêneros, formato e origem dos dados        |
| `readings` | Cada passagem por um livro: status (quero ler, lendo, lido, abandonado), datas de início e fim, nota |
| `sessions` | Cada vez que você leu: horário, fuso, página inicial e final, minutos (opcional) e local             |
| `goals`    | Meta de livros (e de páginas, opcional) de cada ano                                                  |

Um livro conta como "lido no ano" pela data em que foi terminado. Releitura é uma nova linha em `readings`, então conta de novo. O horário de cada sessão é guardado em UTC junto com o fuso, para que uma leitura às 23h não caia no dia seguinte nas estatísticas.

### Mudando o banco de dados

1. Edite `src/db/schema.ts`.
2. Rode `npm run db:generate`. Isso cria um novo arquivo de migração em `drizzle/`.
3. Reabra o app. A migração é aplicada sozinha.

## Comandos úteis

| Comando                 | O que faz                                    |
| ----------------------- | -------------------------------------------- |
| `npm start`             | Inicia o app (mostra o QR code)              |
| `npm run typecheck`     | Confere os tipos do TypeScript               |
| `npm run lint`          | Procura problemas no código                  |
| `npm run db:generate`   | Gera migração depois de mudar o schema       |

## Identidade visual

Versão A do protótipo: verde-petróleo `#1F5F5B`, âmbar `#E0A243` e fundo creme `#F7F3EC` no tema claro; grafite `#1C1C1E` com verde `#7DC0B8` no tema escuro. Títulos em Fraunces, textos e números em Inter. O app segue o modo claro/escuro do celular. Vermelho não é usado como cor de dados.
