# Ordem sugerida
1. ~~Ajustes de Hoje~~
2. ~~Página atual no cadastro (Livro)~~
3. ~~Data aproximada (Livro), já com o calendário (Datas)~~
4. ~~Título da meta (Metas)~~
5. ~~Estatísticas~~
6. ~~Barrinha de progresso (Estante)~~
7. ~~Arrastar entre abas (Firula)~~

# Hoje
~~O card Lendo Hoje ainda exibe outro ícone para "páginas", troque pelo que está sendo usado nas demais páginas~~
- ~~Trocar `document-text-outline` por `book-outline`~~

~~Nos "X de Y" deixar X em bold com fonte escura igual nas outras páginas~~
- ~~Já é assim nos cards de metas; falta no "Página X de Y"~~

~~Trocar subtítulo da página por "Seus livros" já que haverá mais de um sendo mostrado~~
- ~~Sugestão: "Seus livros e a sequência de leitura", porque o subtítulo atual também cita a sequência~~

# Livro
~~Ao adicionar um livro à estante e marcar como Lido o usuário pode adicionar uma data de término de leitura~~

~~(Devemos pensar que no primeiro uso do app o usuario vai adicionar todos os seus livros ja lidos, ele não vai saber a data exata, mas com certeza não vai ser marcado como hoje)~~
- ~~Já existe: o cadastro tem "Terminou em (opcional)", que vem vazio e não assume hoje~~
- ~~Falta: aceitar data aproximada (só o ano, mês e ano ou "não lembro"). Hoje, sem a data exata, o livro fica fora dos lidos do ano~~
- ~~Guardar a precisão da data no banco (precisa de migração). Salvar "2023" como 01/01/2023 distorceria os gráficos por mês e o tempo para terminar~~

~~Como fica para o usuário que vai cadastrar pela primeira vez um livro que ele está lendo agora? Se ele registrar 1 sessão com X páginas isso vai interferir nas métricas dele, deve haver um jeito de cadastrar livros indicando quanto já foi lido sem cadastrar sessão de leitura~~
- ~~Já existe: a primeira sessão tem "Começou na página", que não conta as páginas anteriores nas métricas~~
- ~~Problema: o campo só aparece ao registrar uma leitura, e até lá o progresso fica em 0%~~
- ~~Sugestão: campo "Em que página você está?" no cadastro de "Lendo", salvo na leitura, sem criar sessão (precisa de migração)~~
- ~~Usar esse valor também na capa, na previsão, nas metas do livro e como início da primeira sessão~~

# Estante
~~remover a barrinha de progresso dos Lendo já quando for possível mostrar o progresso pela cor da capa~~
- ~~O progresso pela cor da capa já funciona, mas só no Android~~
- ~~Tirar a barra só no Android e quando o livro tiver capa; nos outros casos, manter~~
- ~~Na grade, informar o progresso também ao leitor de tela~~

# Metas
~~Ao criar uma meta o usuário pode definir um título para ela como "Ler em Fevereiro"~~
- ~~Título opcional (precisa de migração). Sem ele, continua o automático, como "Meta de 2026"~~

# Estatísticas
~~Modificar a sessão de ritmo por gênero pois hoje tem muito texto, muita info junta~~
- ~~Sugestão: uma métrica por vez, com um seletor (páginas por sessão, páginas por dia, dias para terminar) e barras comparando os gêneros~~

~~Modificar a sessão de abandonados para organizar as informações escritas~~
- ~~Sugestão: dois números em destaque (% de abandonados e em que ponto do livro costuma parar) e uma barra por gênero~~

~~Nas duas, levar as explicações longas para um botão de informação~~

# Datas
~~Pensar na opção de usar um calendário para selecionar as datas em vez de escrever elas na mão~~
- ~~Sugestão: manter a digitação e pôr um botão de calendário ao lado. O calendário ajuda em datas recentes, mas é ruim para datas antigas~~

# Firula (só pra bonito)
~~Passar para a página ao lado ao arrastar o dedo na tela horizontalmente~~
- ~~Deixar por último: exige mexer na navegação e pode conflitar com a lista horizontal de capas em Hoje~~

# Ideias para o futuro
Fazer a tela acompanhar o dedo ao arrastar entre as abas, como no Instagram
- Hoje a aba troca no meio do arrasto, com uma animação curta, mas a tela não se move junto com o dedo
- Exige trocar a navegação das abas por um paginador, mantendo a barra, o cabeçalho e o botão de registrar
- Cuidar para não conflitar com a lista de capas em Hoje e o mapa de calor em Estatísticas
