# Lido

App de controle de leitura focado em estatísticas: você registra cada sessão de leitura em poucos segundos e o Lido mostra quantos livros leu no ano, em que dias mais lê, sua sequência de dias lendo e mais.

Feito com React Native + Expo (TypeScript), Expo Router e SQLite local (sem servidor). Os dados ficam só no celular; a internet é usada apenas para buscar livros, capas e sinopses.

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

## Busca de livros (chave do Google Books)

A busca funciona sem configurar nada, usando a Open Library. Para usar o Google Books, que costuma ter mais livros brasileiros, é preciso uma chave gratuita:

1. Entre em https://console.cloud.google.com e crie um projeto.
2. Em **APIs e serviços > Biblioteca**, procure **Books API** e clique em **Ativar**.
3. Em **APIs e serviços > Credenciais**, clique em **Criar credenciais > Chave de API**.
4. Edite a chave e, em **Restrições de API**, permita só a **Books API**.
5. Na pasta do projeto, crie um arquivo chamado `.env.local` com esta linha:

   ```
   EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=sua_chave_aqui
   ```

6. Pare e rode `npm start` de novo.

O `.env.local` não vai para o GitHub. Mas a chave fica dentro do app instalado e pode ser extraída dele, por isso a restrição do passo 4 é importante.

### Livros que você já leu

Um livro adicionado como **"Lido"** sem data de término não conta em nenhum ano (é histórico antigo). Se terminou agora, abra o livro e toque em **"Terminei hoje"**. Para reler, toque em **"Começar releitura"**: cada leitura tem suas próprias sessões e datas.

## Dados de exemplo

Na primeira vez que o app abre em modo de desenvolvimento, ele cria **um ano de leituras fictícias** (cerca de 20 livros e algumas centenas de sessões), para você ver as estatísticas funcionando antes de ter seu próprio histórico.

Em **Ajustes** (o botão no topo, à direita) você pode apagar tudo ou carregar os exemplos de novo.

## Primeira abertura

Quem instala o app e ainda não tem dados vê uma tela de boas-vindas que pede a meta de livros do ano e o livro que está lendo agora. As duas coisas são opcionais. Em modo de desenvolvimento os dados de exemplo pulam essa tela; para vê-la, use **Ver boas-vindas de novo** em **Ajustes**.

## Metas, lembrete e exportação

Na aba **Metas**, você cria metas de livros e, se quiser, de páginas, para o ano, por alguns meses ou entre duas datas. Pode haver várias ao mesmo tempo, e as encerradas ficam como histórico. Ali também dá para criar a meta de um livro: páginas por dia, um prazo em dias ou ler até uma data. O progresso também aparece em Hoje e em Estatísticas.

Em **Ajustes**:

- **Lembrete diário:** uma notificação por dia no horário escolhido, agendada no próprio celular. Funciona no Expo Go.
- **Exportar em CSV:** um arquivo com as leituras e outro com os livros, para abrir no Excel ou no Google Planilhas.

## Build de teste (TestFlight e Play Console)

Os builds são feitos na nuvem pelo EAS; não é preciso Xcode nem Android Studio. O `eas.json` já tem três perfis:

| Perfil        | Para que serve                                                      |
| ------------- | ------------------------------------------------------------------- |
| `preview`     | APK para instalar direto num Android, sem passar pela loja           |
| `production`  | Build para as lojas, com o número do build aumentado sozinho        |
| `development` | Build de desenvolvimento, só se um dia o app precisar de código nativo que o Expo Go não tem |

Na primeira vez:

1. Crie uma conta gratuita em https://expo.dev e entre pelo terminal: `npx eas-cli@latest login`.
2. Ligue o projeto à conta: `npx eas-cli@latest init`.
3. Para o iPhone, é preciso a conta paga do Apple Developer Program. Para o Android, uma conta do Google Play Console (taxa única) com o app já criado.

Depois, a cada versão de teste:

```bash
npx eas-cli@latest build --platform ios --profile production --auto-submit       # vai para o TestFlight
npx eas-cli@latest build --platform android --profile production --auto-submit   # vai para o teste interno
```

Na primeira vez o EAS pede o login da Apple e cria os certificados sozinho. Para o Android, ele precisa de uma chave de conta de serviço do Google Play: veja https://docs.expo.dev/submit/android/. No Play Console a versão fica como rascunho no teste interno até você liberar.

Para só testar num Android, sem loja: `npx eas-cli@latest build --platform android --profile preview`. No fim aparece um link para instalar o APK.

O identificador do app nas lojas é `com.eduardopisoni.lido`, definido no `app.json`. Ele não pode mudar depois do primeiro envio.

A política de privacidade pedida pelo Play Console fica em [`docs/privacidade.md`](docs/privacidade.md). Atualize-a sempre que o app passar a usar ou enviar dados novos.

## Estrutura do projeto

```
src/
  app/                 Telas (cada arquivo é uma rota do Expo Router)
    _layout.tsx        Raiz: fontes, tema, banco e navegação em pilha
    boas-vindas.tsx    Primeira abertura: meta do ano e livro atual
    registrar.tsx      Modal "Registrar leitura"
    livro/buscar.tsx   Modal "Adicionar livro" (busca na internet)
    livro/edicoes.tsx  Modal "Edições" (todas as edições de um resultado da busca)
    livro/novo.tsx     Modal "Dados do livro" (cadastro, preenchido pela busca ou manual)
    livro/[id]/        Detalhes do livro (index) e modal "Editar livro" (editar)
    ajustes.tsx        Ajustes: lembrete, backup, importação e dados
    meta.tsx           Modal "Meta de leitura" (criar ou editar uma meta)
    (tabs)/            As quatro abas: Hoje, Estante, Estatísticas e Metas (em andamento, próximas e encerradas)
  components/          Componentes visuais (botão, cartão, textos...)
  db/
    schema.ts          Modelo de dados: books, readings, sessions, goals, locations
    client.ts          Conexão com o SQLite
    provider.tsx       Aplica as migrações e cria os dados de exemplo
    seed.ts            Gerador dos dados de exemplo
    books.ts           Estante: lista, detalhes, cadastro, edição e exclusão
    sessions.ts        Registro de sessões de leitura
    locations.ts       Locais de leitura criados pelo usuário
    session-plan.ts    Regras de página e horário de uma sessão nova
    stats.ts           Consultas de estatística
    goals.ts           Metas gerais, em andamento e encerradas
    export.ts          Conteúdo dos arquivos CSV
    stats-math.ts      Contas das estatísticas: meses, sequências e mapa de calor
    use-db-query.ts    Hook que atualiza a tela quando os dados mudam
  lib/
    book-search.ts     Busca no Google Books, com a Open Library de reserva
    reminder.ts        Lembrete diário (notificação local)
    welcome.ts         Controla se as boas-vindas já foram vistas
    share-file.ts      Grava e compartilha os arquivos CSV
  theme/               Cores (claro e escuro), fontes e espaçamentos
drizzle/               Migrações do banco (geradas automaticamente)
```

### Modelo de dados

| Tabela     | O que guarda                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `books`    | O catálogo: título, autores, ISBN, total de páginas, capa, gêneros, sinopse, formato, propriedade, cor da capa e origem dos dados |
| `readings` | Cada passagem por um livro: status (quero ler, lendo, lido, abandonado), datas de início e fim, nota |
| `sessions` | Cada vez que você leu: horário, fuso, página inicial e final, minutos (opcional) e local             |
| `goals`    | Metas de livros (e de páginas, opcional) de um período; as encerradas ficam como histórico           |
| `locations` | Locais de leitura criados pelo usuário, como "na piscina"                                            |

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
