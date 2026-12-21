# CLAUDE.md

Guia para o Claude Code trabalhar neste repositorio. O codigo nao tem comentarios: o porque das
decisoes mora aqui. Quase toda regra abaixo foi pedida ou corrigida pelo usuario; quando um item diz
"nao reintroduza", a alternativa ja foi entregue e recusada.

## Sobre o projeto
Frontend de financas pessoais: dashboard, lancamentos, contas e cartoes (com faturas e compras
parceladas), investimentos, planejamento (orcamento, recorrentes, previsao, agenda, "Posso comprar?",
metas), relatorios e a retrospectiva do ano. O produto se chama **Prisma** em todo lugar: repositorio,
`package.json`, `NOME_APLICACAO` (`src/constants/aplicacao.ts`), `<title>` do `index.html` e prefixo
`prisma:*` do `localStorage`. Renomeou um, renomeie todos.

O backend e o PrismaAPI (Java / Spring Boot / PostgreSQL, em `D:\Projetos\PrismaAPI`). **Nao ha mocks
no frontend**: todo dado vem da API, e sem ela as telas abrem no estado de erro com "Tentar de novo". A
camada `services/mocks` e a flag `VITE_USE_MOCKS` foram removidas a pedido do usuario e so voltam se ele
pedir. Calculo de saldo, fatura, previsao, avisos, agenda e evolucao e trabalho do backend.

**O `API_CONTRACT.md` da raiz so existe enquanto ha pendencia** — hoje ele nao existe. Ele lista apenas o
que o PrismaAPI ainda precisa implementar para acompanhar o frontend, conferido contra o codigo do backend,
e sai quando a ultima pendencia sai. Ao mudar um tipo em `src/types/dto/`, uma rota em
`src/api/rotasApi.ts` ou uma regra que o backend aplica, recrie-o com a pendencia no mesmo trabalho.

**Ordem de publicacao: a API antes do frontend.** Cada recurso abaixo depende da versao do PrismaAPI
indicada; numa API anterior, a tela quebra do jeito descrito.

| Recurso do frontend | PrismaAPI | Numa API anterior |
| --- | --- | --- |
| Paginacao de lancamentos, `GET /lancamentos/{id}`, recorte por mes do `GET /faturas` (PRM-59 a 61) | `v1.0.14` | Lancamentos quebra |
| Lembretes de metas 7/15/30 e de investimentos 15/30/60 (PRM-68) | `v1.0.17` | 7 dias em metas responde `400` |
| `GET /simulacoes/compra`, `comprasCartao` da previsao, tela `SIMULACAO_COMPRA` (PRM-71) | PRM-71 de la | Coluna Cartao vazia, "Posso comprar?" com erro |
| `livreParaGastar` e `/limite-gastos` (PRM-73) | PRM-72 de la | Sem a faixa; painel com "Tentar de novo" |
| `GET /agenda`, tela `AGENDA`, aviso `DIA_NEGATIVO_PREVISTO` (PRM-74) | PRM-73 de la | Agenda com "Tentar de novo" |
| `custoAnual`, `historico`, `aumentos` das recorrentes, aviso `ASSINATURA_MAIS_CARA` (PRM-75) | PRM-74 de la | Cartoes sem custo por ano nem historico |
| `investidoNoPeriodo` do resumo de relatorios (PRM-76) | PRM-75 de la | O investido aparece dentro de "Sobrou" |
| `GET /retrospectivas/{ano}` (PRM-77) | PRM-76 de la | Sem convite; tela com "Tentar de novo" |

O `README.md` documenta instalacao e variaveis. Tres documentos que divergem valem menos que um so.

## Antes de mudar qualquer tela
**Primeiro a imagem, depois o codigo** (pedido do usuario em 14 de Dezembro de 2026). Tela nova, campo,
filtro, botao ou texto adicionado, alterado ou removido: gere imagens numeradas das ideias e espere a
escolha. Texto e desenho em ASCII foram recusados ("nao consigo visualizar"). Ideia de movimento vai em
video gravado do app de dev.

- Tela inteira, com menu e header, em 1920x903, no tema escuro (mais o claro), com tokens, fontes e icones
  do projeto. Nada disso entra no repositorio: o trabalho fica no scratchpad.
- Tela que ja existe: abra o app de dev (Vite 5180, API 9017) num Chrome headless com perfil proprio,
  injete a ideia e fotografe por CDP; dados de exemplo trocando a resposta da API so na imagem. Tela nova:
  HTML a parte com os tokens de `tokens.css`. O headless trava ~1 s ao montar telas pesadas: medicao de
  ritmo (quadros perdidos, atrasos) se confere no Chrome do usuario.
- Entrega em `Downloads/Prisma-ideias-<assunto>/` (`ideia-N.png` e `ideias.html`), aberta no Chrome do
  usuario, com uma tabela de ponto forte e ponto fraco e a recomendacao.
- Mistura pedida ("a 5 com o titulo da 3") vira imagem nova antes do codigo.
- Escolhida a ideia, registre aqui o arranjo aprovado e os recusados.

## Comandos
```bash
npm install         # instala dependencias
npm run dev         # servidor de desenvolvimento em http://localhost:5173
npm run build       # tsc -b + build de producao
npm run preview     # serve o build de producao
npm run typecheck   # apenas checagem de tipos (tsc -b)
npm test            # testes unitarios (vitest run)

npm install --prefix video       # dependencias do video de apresentacao
npm run render --prefix video    # trilha + video/out/prisma-apresentacao.mp4 em 4K (3840x2160) a 60 fps
npm run render:celular --prefix video  # o mesmo video em 9:16, video/out/prisma-apresentacao-celular.mp4 (2160x3840)
npm run gif --prefix video       # video/apresentacao.gif do README (640px, 8 fps, 48 cores, abaixo de 10 MB)
npm run estudio --prefix video   # Remotion Studio
```

Nao ha linter nem formatter. **Antes de dar uma tarefa por concluida: `npm run typecheck`** depois de
mexer em `.ts`/`.tsx`, **e `npm test`** quando a mudanca toca regra coberta por teste. Os testes sao
Vitest, ao lado do arquivo testado (`*.test.ts`), e rodam sobre o `vite.config.ts`, entao o alias `@/`
vale neles. Cobrem as regras puras: validacao de campo, mascara de valor (edicao em funcoes puras para
digitacao, cursor e exclusao serem testaveis sem DOM), filtros que vao ao servidor (lancamentos,
simulacao, recorte de faturas), paginacao, falha de tela, limite dos cartoes, eixos de grafico, frases
(simulacao, recorrentes, agenda, "Livre para gastar"), limite de gastos, passos da barra de arrastar,
geometrias (curva dos cartoes, Mapa do dinheiro, rotulo "Quero manter"), onda das telas e retrospectiva.
Regra pura nova ganha teste ao lado. A CI ainda nao roda `npm test`.

O script usa `tsc -b`, e nao `tsc --noEmit`: o `tsconfig.json` da raiz e uma solucao com `references` e
`files: []`, entao `--noEmit` nao checa arquivo nenhum e passa sempre. Como `tsconfig.app.json` ja tem
`noEmit: true`, o `-b` checa sem gerar saida. Nao volte o script.

## Stack

| Camada | Escolha |
| --- | --- |
| Build | Vite 7 |
| UI | React 18 + TypeScript 5 (`strict`) |
| Rotas | React Router 7, no modo declarativo (`BrowserRouter`) |
| Estilos | CSS Modules + custom properties (sem framework de UI) |
| Icones | lucide-react |
| Graficos | Recharts |
| Testes | Vitest 4 |

## Regras de arquitetura
Invariantes do projeto. Quebra-las e o erro mais caro que se pode cometer aqui.

1. **Variaveis de ambiente so em `src/constants/ambiente.ts`.** Nenhum outro arquivo le
   `import.meta.env`; flag nova entra no objeto `ambiente`. O mesmo arquivo le
   `window.__PRISMA_CONFIG__`, escrito pelo `public/config.js` (vazio no desenvolvimento, regravado pelo
   container ao subir), que tem prioridade sobre o `VITE_API_URL`.

2. **URLs da API so em `src/api/rotasApi.ts`.**

3. **Componentes nunca chamam `fetch` nem `clienteHttp`.** Chamam services, camadas finas sobre o
   `clienteHttp`, sempre neste formato:

   ```ts
   export const dashboardService = {
     buscarResumo(period?: DashboardRequestDTO, signal?: AbortSignal): Promise<DashboardResponseDTO> {
       return clienteHttp.get<DashboardResponseDTO>(rotasApi.dashboard.resumo, {
         consulta: { dataInicial: period?.dataInicial, dataFinal: period?.dataFinal },
         signal,
       });
     },
   };
   ```

4. **Nenhum hex em componente.** Cor, espacamento, raio e tipografia saem de `src/styles/tokens.css`,
   sob `[data-theme='light']` e `[data-theme='dark']`.

5. **Rotas so em `src/routes/caminhos.ts`.** Links usam `caminhos.x`. A raiz `/` redireciona para
   `caminhos.dashboard`, para toda tela ter endereco com nome. O mesmo arquivo guarda os query params
   (`busca`, `categoria`, `conta`, `cartao`, `compra`, `fatura`, `investimento`, `meta`, `recorrente`,
   `dia`, `novo`, `editar`, `dataInicial`, `dataFinal`), que sao contrato entre telas. Todos sao
   transitorios: a tela os le e limpa a URL (`setSearchParams({}, { replace: true })`), para voltar no
   historico nao reabrir formulario nem refiltrar. Estado de filtro e de visualizacao nunca vai para a
   query string.

6. **Contratos de dominio em `src/types/`** — sao o contrato do PrismaAPI, e mudar um tipo e decisao de
   API. Um arquivo por DTO em `dto/<pacote>/` (com os mesmos subpacotes do backend), um por enum em
   `enums/`, `ErrorResponseDTO` em `dto/erro/` e o que so o frontend usa (`ID`, `TokenCor`, `Opcao`) em
   `comum/`. **O que entra na API e `<Nome>RequestDTO` e o que ela responde e `<Nome>ResponseDTO`**,
   inclusive os aninhados e os filtros de consulta; nenhum tipo serve aos dois lados. Todos sao
   reexportados por `@/types`; DTO novo entra no barril. **Todo campo e em portugues**: query param e
   campo JSON em camelCase sem acento (`dataInicial`, `idCartao`), enum em MAIUSCULAS (`CARTAO_CREDITO`),
   recorte sempre `dataInicial`/`dataFinal`, rotas em kebab-case sem acento (`/contas/origens`). O banco e
   snake_case e a traducao acontece so no mapeamento JPA. Ao renomear campo, lembre que `dataKey` do
   Recharts e chaves de `query` nos services sao string e nao passam pelo compilador. So Lancamentos e
   paginado, com DTO proprio (`PaginaLancamentosResponseDTO`); nao introduza `Page<T>` generico nem pagine
   outra listagem sem o usuario pedir.

7. **Nada de `<select>` nem `<input type="date">` nativos** — o navegador os desenha com as cores do
   sistema, e no tema escuro ficavam ilegiveis. Escolha usa `components/ui/CampoSelecao` (combobox com
   `role="listbox"`); data usa `components/ui/SeletorData`. A lista vai para um portal no `body` com
   posicao fixa (absoluta, seria cortada pelo modal que rola), por isso `--z-popover` fica acima de
   `--z-modal` — nao inverta. No `SeletorData` **o foco fica no gatilho**, com o dia anunciado por
   `aria-activedescendant` (foco no portal brigaria com a trava de Tab do `Modal`), e o Escape do
   calendario chama `stopPropagation`, senao fecharia o formulario.
   - **A lista do `CampoSelecao` se desenrola a partir do gatilho e se recolhe nele** (pedido do
     usuario): `clip-path` de cima para baixo (de baixo para cima com `data-lado="acima"`), opcoes em
     cascata, saida inversa mais rapida com `--ease-in`. O recorte aberto e `inset(-40px)`, folga para a
     sombra. A lista continua montada ate o `animationend` da saida (`usePresencaDaLista`).
   - **Filtro tem a largura da maior opcao**: fora de formulario o `CampoSelecao` recebe
     `larguraPelaMaiorOpcao` e nao leva `width` no CSS (o gatilho empilha os rotulos invisiveis na mesma
     celula e mede o mais longo). Abaixo de 600px os filtros ocupam a linha inteira. Excecao em
     Lancamentos (ver "Lancamentos e saldo").

8. **Excecao ao token de cor: Recharts**, que escreve cor como atributo SVG, onde `var()` nao resolve de
   forma confiavel. Use `usePaletaGrafico`, que le os tokens computados e recalcula na troca de tema. Duas
   familias que nao se misturam: as **series** (`--chart-1` a `--chart-8`) sao semanticas (receita,
   despesa, saldo, aporte); a **paleta categorica** (`--palette-1` a `--palette-16`) da identidade a
   categoria ou classe de ativo, com token fixo por item (`CategoriaResponseDTO.tokenCor`,
   `corClasseAtivo`). Fora do Recharts, `corDaPaleta(token)` devolve o `var()`. As dezesseis cores sairam
   de script: todas passam de 4:1 sobre a superficie nos dois temas, e a menor distancia OKLab entre duas
   despesas e 0,076 no claro e 0,084 no escuro. Ao mexer numa cor, refaca a conta.

## Estrutura
```
.github/workflows/  ci (PR), release (merge na main -> Docker Hub + tag)
docker/            nginx.conf, 40-prisma-config.sh (gera config.js no start)
public/            favicon, config.js (configuracao de execucao, vazia no dev)
video/             pacote Remotion do video de apresentacao (ver abaixo)
src/
├── api/           clienteHttp, ErroApi, rotasApi
├── components/    ui (primitivos), comum (ValorMonetario, BarraResumo, NavegadorMes...), graficos,
│                  layout (menu, header, TelaEmOnda), boasVindas, erro, e uma pasta por pacote do backend
├── constants/     gerais na raiz (ambiente, aplicacao, navegacao, validacao, notificacoes, cores) e
│                  <pacote>/<pacote>.ts
├── hooks/         gerais na raiz e de pacote (fatura/, compraparcelada/, conta/)
├── layouts/       LayoutAplicacao (sidebar + header + conteudo)
├── pages/         <pacote>/Pagina*, sem barril (carregamento por tela)
├── providers/     Tema, Notificacoes, Telas, Avisos, Periodo e ProvedoresAplicacao
├── routes/        RotasAplicacao, caminhos, carregarTela
├── services/      <pacote>/<pacote>.service.ts, um por controller
├── styles/        tokens.css, global.css
├── types/         comum/, dto/<pacote>/<Nome>(Request|Response)DTO.ts, enums/<Nome>.ts, index.ts
└── utils/         formatacao, data, validacao, mascaraValor, foco, rolagem, eixoGrafico...
```

**Organizacao por pacote, como no PrismaAPI.** Cada camada (`components`, `pages`, `services`,
`types/dto`, `constants`, hooks de dominio) se divide pelos pacotes do backend, com o mesmo nome no
singular e sem separador: `conta`, `cartao`, `fatura`, `compraparcelada`, `lancamento`, `investimento`,
`recorrente`, `meta`, `agenda`, `simulacao`, `relatorio`, `retrospectiva`, `aviso`, `tela`... O que nao e
de um dominio (ui, comum, graficos, layout, boasVindas, erro, providers, utils, hooks gerais) fica pela
funcao. Pacote novo no backend ganha a mesma pasta em cada camada que o usar. Excecoes: `metapreco` so
existe em `types/dto` (como no backend), e `configuracao` so em `pages`, porque a tela junta aviso, tela,
limite de gastos e sistema.

- **Um service por controller do backend**: `cartaoService`, `faturaService` (faturas e pagamento da
  fatura) e `compraParceladaService` (compras e pagamento de parcela) sao tres, como os controllers. O
  objeto leva o nome do pacote no singular, e todos saem do barril `@/services`.
- **Cada nome mora no pacote do dominio dele**: rotulo e tom de fatura em `constants/fatura` e
  `components/fatura/aparencia`, parcela em `constants/compraparcelada`; cartao fica so com tipo,
  situacao, limite e `TODOS_CARTOES`.
- Regra pura de uma tela mora ao lado dos componentes, com teste (`leitura.ts` da agenda e das
  recorrentes, `resposta.ts` da simulacao, `montagemDoMapa.ts`, `contaDoLivre.ts`, `calculoLimite.ts`);
  coreografia de saida tambem (`saidaDaAgenda`, `saidaDosRelatorios`).
- Cada pasta de componentes tem um `index.ts` de barril — componente novo e exportado la.
- **O shell importa pelo arquivo, nao pelo barril**: `Cabecalho` importa `@/components/aviso/PainelAvisos`
  e `LayoutAplicacao`, `@/components/tela/TelaOculta`. Pelo barril, o CSS de componentes que so
  Configuracoes usa ia para o pacote inicial (import de CSS e efeito colateral e nao sai no tree-shaking:
  foram 4,5 kB a mais). Vale para qualquer componente que o layout, o `Aplicacao` ou o dashboard importem
  (o `ConviteRetrospectiva` tambem e importado pelo arquivo).

**`video/`** tem `package.json` proprio e fica fora do build, da CI e do Docker; uma cena por tela do app.
`src/linhaDoTempo.ts` guarda cues e valores em passos de 1/30 s; o render e a 60 fps e cada quadro le o
passo fracionario por `usePasso` (`animacao.ts`). `scripts/gerarAudio.ts` arranja a trilha sintetizada
(150 BPM, acentos na grade de 12 passos) sobre o DSP de `scripts/sintese.ts`. A versao de celular e a
composicao `ApresentacaoPrismaCelular` (1080x1920 a `--scale=2`), com a mesma linha do tempo e trilha;
quem muda o layout e `src/formato.ts` (`useRetrato`). No retrato: texto e cartao empilhados e centrados
com 40px entre os dois; notificacao 24px abaixo do cartao, centrada, com os 520px da paisagem (presa na
base ficava longe e pesada); cartao que muda de altura reserva a maior (`alturaCartaoRetrato`), senao o
titulo centrado com ele pula.

## Convencoes de codigo

- **Alias `@/` aponta para `src/`.** Import absoluto entre pastas; relativo so na mesma pasta.
- **Um `.module.css` ao lado do componente**, com o mesmo nome.
- **Texto de interface e portugues brasileiro acentuado** — titulo, label, placeholder, `aria-label`,
  erro, toast — em capitalizacao de frase ("Últimos lançamentos"), nunca title case nem tudo minusculo.
- **O separador entre dois trechos de texto e o travessao, e o trecho seguinte comeca em maiuscula**:
  "Contas — Venceu há 54 dias", "10x — Notebook". O ponto medio (`·`) foi tirado do projeto inteiro,
  inclusive do `AvisoService` do PrismaAPI e do video. Nao o reintroduza.
- **O que nao aparece na tela e ASCII puro**: variaveis, chaves, ids (`cat-saude`) e os caminhos de
  `caminhos.ts` (`/lancamentos`, `/configuracoes`).
- **O projeto nao tem comentarios** — nem de linha, de bloco ou JSDoc, em `.ts`, `.tsx`, `.css`,
  `index.html` e `.gitignore`. Excecoes: as explicacoes das variaveis em `.env.example` e a diretiva
  `/// <reference types="vite/client" />` de `src/vite-env.d.ts`, que nao e comentario.
- **Uma responsabilidade por funcao, e `export` so no que outro arquivo usa** (PRM-65, como no
  PrismaAPI). Logica longa vira passos com nome em funcoes do proprio modulo (validar em
  `errosDosValores` + `errosDasEscolhas`, montar o envio em `paraPayload`, previa em `previaDe...`).
  Componente que junta varias partes da tela ganha subcomponentes no mesmo arquivo (privados, com o
  mesmo `.module.css`), e estado com efeito proprio vira hook nomeado no mesmo arquivo
  (`useGravacao*` das paginas, `useChegadaNoHistorico`, `usePaginaDeLancamentos`). Regra pura que
  cresce sai para um `.ts` ao lado (`registroInvestimento`, como `calculoAcoes`). Tipo, funcao ou
  constante que so o arquivo usa nao leva `export` — o "private" do TypeScript. Nao ha metodo `static`
  alem do `getDerivedStateFromError` do `LimiteDeErro`, que o React exige estatico. Ao extrair,
  cuidado com prop testada por verdade: `acao` do `CabecalhoPainel` e `children` do
  `DialogoConfirmacao` desenham um involucro quando nao sao `null`, entao a condicao fica na chamada,
  nao dentro de um componente que devolve `null`; e estado que precisa sobreviver ao fechar (o grupo
  "Lidos e adiados" do sino) fica em quem continua montado.
- `tsconfig` roda com `noUnusedLocals`, `noUnusedParameters` e `noUncheckedIndexedAccess`: indice de
  array devolve `T | undefined` — trate, nao use `!`.
- Moeda, numero e data passam por `src/utils/formatacao.ts` (`Intl`, `LOCALIDADE = 'pt-BR'`,
  `MOEDA = 'BRL'`). Datas por extenso saem de `formatarDataPorExtenso` ("03 de Dezembro de 2026", mes em
  maiuscula), base de `formatarDataCompleta` e `formatarInstanteCompleto`.
- Dados assincronos das paginas vao por `useDadosAssincronos` (loading, erro e cancelamento).

## Valor monetario e variacao
- **Valor na tela sempre pelo `ValorMonetario`**, nunca `{formatarMoeda(x)}` no JSX: "R$" num span na
  familia de interface (0,68em) e os digitos num `.tabular` na familia de numeros (senao o cifrao herda o
  tracking negativo dos numeros). **O sinal fica entre o "R$" e os algarismos, em todo o app** ("R$
  +1.000,00", "R$ −55,90"), pedido do usuario em 1 de Dezembro de 2026; "+R$"/"−R$" nao volta. Vale para
  texto formatado (`formatarMoeda`, `formatarMoedaCompacta`, `formatadorEixoMoeda`, testados). O negativo
  e o `−` tipografico (U+2212), o `+` leva peso 700, valor zero nao leva sinal, e o sinal sobe 0,15em para
  parecer centrado nos algarismos do Archivo. **Percentual com sinal passa pelo `PercentualComSinal`**
  (mesmo desenho de sinal), nunca por texto puro: escrito como "+64,0%" o sinal ficava maior e mais baixo
  que o do valor ao lado (apontado pelo usuario em Investimentos).
- **Dois modos de movimento que nao se sobrepoem.** `contarAoAparecer` conta de zero ate o valor uma vez,
  ao aparecer (`usePartidaVisivel`); `animar` rola os algarismos quando o valor muda (durante a contagem os
  digitos sao a faixa e as rodas assumem no fim). Os dois valem so para os indicadores-titulo: no dashboard,
  saldo, patrimonio, as tres linhas de fluxo e os quatro tiles; em Contas, Cartoes, Faturas e
  Parcelamentos, a `BarraResumo`. Cartoes de lista nao contam. Excecoes pedidas pelo usuario: o cabecalho
  e a faixa de numeros do detalhe de investimento rolam ao registrar (com `NumeroRolante` para o que nao
  e reais), e o preco atual e os seis numeros da analise da meta. A trava de "ja contou" fecha na
  **chegada**, nunca na partida (o `StrictMode` monta duas vezes no dev).
- **O numero ja aparece crescendo e nunca trava** (pedido do usuario: "chega no 880 e pouco, trava e pula
  direto para o 919"). A contagem e uma faixa de 72 quadros prontos (`quadrosDaContagem`, testado), numa coluna
  de texto que passa por uma janela de uma linha com `transform` e `steps()` em 1.200 ms, desaceleracao
  quadratica: quem anda e a placa de video, entao a pagina travada nao para o numero. O Kaspersky da maquina do
  usuario injeta um script em toda pagina e, uns 500 ms depois do `load`, bloqueia a tela por 270 ms, no meio da
  contagem. A faixa parte no primeiro quadro em que o numero deixa de ser transparente (`usePartidaVisivel`, por
  `checkVisibility`).
  - Recusado: esperar a pagina assentar para so entao contar ("carrega a tela, fica zerado [...] da a sensacao
    que o sistema ta travando"). Nao reintroduza espera com o numero em 0,00, nem valor trocado por
    `requestAnimationFrame`, nem a curva de quinto grau (arrastava o fim).
  - A faixa e alinhada pela linha de base da janela, senao o numero andava 1px na chegada, e a linha dela e
    multipla de 4px com folga, senao a virgula do quadro vizinho vazava. O percurso total fica abaixo de 4.000px
    no maior corpo, o limite do que o navegador pinta adiantado. `animarNumero` (limite de gastos) continua por
    quadro, com a mesma curva e no maximo 34 ms de avanco por quadro.
  - Confira por gravacao da tela com recarga real: `requestAnimationFrame` nao enxerga a placa de video.
- **O passo da roda e inteiro em pixels**: `--roll-step: round(1.12em, 4px)`. Com 1,12em cru cada
  algarismo parava numa fracao de pixel diferente e alguns ficavam 1px acima; multiplo de 4 para seguir
  inteiro em 125%, 150% e 175% do Windows. Altura da face, `line-height` do encaixe e a contagem
  (`.counting`) saem todos do `--roll-step`, senao a linha pula ao trocar de fase. O `@supports` mantem
  `1.12em` onde `round()` nao existe.
- **No `IndicadorVariacao` a seta segue o numero e a cor segue a noticia.** `sentidoFavoravel` (padrao
  `ALTA`) e o sentido verde; despesa e `BAIXA`. Cor invertida nunca aparece sem a palavra:
  `legendaVariacaoGasto` ("Gastou mais"/"Gastou menos") e `legendaVariacaoReceita`. Indicador novo em que
  menos e melhor passa `BAIXA` e uma legenda com a palavra. As versoes "cor fixa invertida sem palavra" e
  "cor segue a seta" foram apontadas como erro. O mesmo vale para a comparacao com a fatura anterior e
  para o `VariacaoPreco` das metas.
- **O percentual e a legenda dividem a linha de base** (`align-items: baseline`, so o `svg` centrado):
  Archivo e Instrument Sans tem ascendentes diferentes.
- **Sem base de comparacao, a variacao e em reais.** `VariacaoResponseDTO` sempre traz `diferenca` e so
  traz `percentual` quando ele diz algo (o PrismaAPI o omite com janela anterior zero ou acima de 999%).
  Escolha do usuario depois de ver "+175257,3%" e "0,0%".
- **O icone do canto de Receitas e Despesas no dashboard leva a cor da noticia** (`iconeSegueVariacao`);
  Investimentos e Fatura ficam sempre azuis. No mouse a cor aparece no hover; no toque fica fixa.

## Tema

- Tres modos: claro, escuro e sistema, em Configuracoes, com atalho no header. Um script inline no
  `index.html` aplica o tema salvo antes do React (mexeu em `CHAVE_TEMA`, atualize o script). O
  `ProvedorTema` grava `data-theme` no `documentElement` **durante o render**, para quem le tokens
  computados (Recharts) ver o tema certo no mesmo ciclo. O script e o provedor tambem gravam `--canvas`
  nas `meta[name="theme-color"]`, para a barra do Safari seguir o tema do app e nao o do sistema.
- Cinzas neutros, sem desvio de matiz; a cor fica para o acento e os estados semanticos. Escala de
  elevacao: `canvas < surface < surface-raised < surface-muted`.
- **Contraste e requisito**: texto 4.5:1 e grafico 3:1 sobre a superficie em que aparece, nos dois
  temas — inclusive o par cor/fundo dos selos (`--positive` sobre `--positive-soft` etc.).
- **Pares de texto e de grafico nao se unificam.** `--chart-2`/`--chart-3` sao parentes de
  `--positive`/`--negative`, mais claros e saturados (objeto grafico, 3:1). `--warning-graphic` e o
  terceiro par: amarelo escurecido vira marrom, entao o par grafico mantem matiz e saturacao e sobe sete
  pontos de luminosidade (`#ab7600`, 3.95:1, contra `#8a6000` do texto). Vale so onde a cor e forma —
  barra do `BarraProgresso`, faixa do mes mais apertado na previsao, borda do toast de aviso; selo,
  sino, data e titulo ficam no `--warning`. No escuro os dois coincidem.
- `--heat-0` a `--heat-4` sao a escala do calendario de gastos (do cinza de superficie ao
  `--negative`). Objeto grafico: so precisam distinguir do vizinho. Nao use para texto nem selo.
- `--counter`/`--counter-contrast` sao o par do contador do sino (ver Avisos).
- Os tokens `--brand-*` ficam em `:root` e valem nos dois temas: logotipo nao muda com o tema.
- **Tokens de movimento**: `--ease-out` (cor, borda, sombra, giro de seta); `--ease-in` (o que sai de
  cena); `--ease-spring`, o unico com ultrapassagem (entrada de item de lista e de popover, curso do
  `Interruptor`, roda de algarismo, hover do menu); `--duration-fast/base/slow`; `--stagger-step`.
- **Entrada de lista e a classe global `.list-item-in`** (`global.css`), com `style={{ '--i': index }}`.
  Keyframe em `.module.css` tem o nome reescrito pelo CSS Modules, entao uma animacao compartilhada
  precisa ser global; keyframes de uso local ficam no proprio modulo.
- **Troca de recorte nao e corte seco.** A classe global `.refreshing` marca o bloco de conteudo de cada
  tela: com o `aria-busy` ligado ele recua para 55% e volta ao chegar o dado. A atenuacao entra com
  atraso de `--duration-fast` e sai sem atraso (resposta rapida nao pisca); so a opacidade se move,
  para o `ValorMonetario` continuar montado e rolar; sob `prefers-reduced-motion` o recuo e cancelado
  por completo (zerar so a duracao viraria pisca). Filtro aplicado em memoria nao passa por isso.
- **Todo X que fecha fica vermelho no hover**: classe global `.botao-fechar` (`--negative` sobre
  `--negative-soft`) no X do `Modal`, do drawer, da busca no celular e da notificacao. X que nao fecha
  (como "Limpar filtros") nao leva a classe.

## Interacao, toque e responsividade
- **Hover so com mouse.** Todo `:hover` vai dentro de `@media (hover: hover)`, seguido de
  `@media (hover: none)` com as mesmas regras em `:active` — no iPhone o hover "grudava" (PRM-55). Destaque
  de cartao por foco usa `:has(:focus-visible)`, nao `:focus-within`.
- **Toque sem realce nem atraso**: `-webkit-tap-highlight-color: transparent` no `html` e `touch-action:
  manipulation` em links, botoes e papeis de controle.
- **Alvos de toque**: `--control-height`, `--control-height-sm`, `--control-font` e `--tap-size` mudam em
  `@media (pointer: coarse)` — alvo de 44px e campo com corpo de 16px (com menos o Safari do iOS da zoom).
- `prefers-reduced-motion` e respeitado globalmente — animacao nova cobre esse caso.
- **Sidebar**: fixa no desktop, recolhida (76px) persistida em `localStorage`. Abaixo de 1100px vira
  drawer com scrim, fecha ao navegar e no Esc, trava a rolagem e, fechada, fica `visibility: hidden` para o
  Tab nao entrar.
- **Nada de esconder acao sem substituto**: na faixa estreita a busca vira um botao e "Novo lançamento"
  perde o rotulo mas fica como icone.
- **Tabela so quando cabe; senao, cartoes** (`useTabelaCabe`, em Lancamentos, Previsao e "Últimos lançamentos"): mede quanto a
  tabela transborda da area, e nao a janela, porque menu recolhido e dados mudam a conta. Abaixo de 900px
  sao sempre cartoes. Os cartoes nao tem cabecalho de coluna, entao ganham o "Ordenar por:".
- **Grades de cartoes usam `auto-fill` com largura minima**: o conteudo decide quando quebrar. Dashboard:
  4 → 2 → 1.
- **A `BarraResumo` se arruma pela propria largura (container query) e pela quantidade de itens**, e nao
  pela janela, porque o menu aberto tira 264px dela (com a janela, o numero de Investimentos invadia o item
  ao lado). Com numero impar de itens abaixo de 640px, o primeiro ocupa a linha inteira.
- **O eixo Y em reais tem a largura do maior rotulo** (`useLarguraEixoMoeda`, medido em canvas).
- **No celular o modal e uma folha que sobe de baixo**, presa a base com a area segura. Os tres botoes de
  acao de Lancamentos preenchem a linha.

## Padroes de tela compartilhados
- **Toda tela entra e sai em onda** (`TelaEmOnda`, pedido do usuario; a "ideia 7" entre sete gravadas em
  video: a onda da 3 no ritmo da 1). Cada peca aparece na ordem da distancia ate o canto de cima a
  esquerda (`atrasosDaOnda`, horizontal com peso 0,55), subindo 10px de 98% em 200 ms; na saida uma
  copia da tela (`useSaidaAnimada('dissolver')`) faz a onda ao contrario. Recusadas: cascata de blocos
  sozinha, direcao pelo menu, onda longa de 800 ms, cortina nos paineis, profundidade com desfoque e
  paineis em cascata com o conteudo em onda.
  - **O involucro fica no `LayoutAplicacao`**, em volta do `Outlet`, e vale para toda tela nova. Agenda,
    "Posso comprar?", Relatorios e Configuracoes tem coreografia propria (`TELAS_COM_ENTRADA_PROPRIA`).
  - **As pecas sao marcadas, nao adivinhadas**: `data-onda="peca"` no que entra sozinho (cabecalho da
    pagina, linha da `Tabela`, item da `BarraResumo`, cartoes, `Paginacao`, `EstadoVazio`, o convite da
    retrospectiva) e `data-onda="bloco"` na moldura (`Painel`, `BarraResumo`, `PainelSaldo`,
    `LivreParaGastar`). Bloco com peca dentro so aparece e as pecas fazem a onda. `h2` solto tambem conta;
    peca dentro de peca nao anima. **Cartao ou bloco novo de tela leva a marca**, senao aparece de uma vez
    antes do resto — foi o defeito do convite "Seu 2026 em dinheiro esta pronto", apontado pelo usuario.
  - **A onda espera os dados**: a tela fica invisivel ate ter o `h1` e nenhum `[aria-busy="true"]`. Quem
    carrega por conta propria e precisa entrar junto segura a onda com um `aria-busy` escondido enquanto
    espera (o convite faz isso). Se passa de 300 ms, o esqueleto aparece num esmaecimento e a onda vem com
    o conteudo. So na chegada a tela; so as pecas na janela animam.
  - **Uma tela nunca cruza com a outra**: a seguinte so comeca a aparecer depois que a copia da anterior
    sumiu, com uma folga curta (`FOLGA_ENTRE_AS_TELAS_MS`, `FOLGA_ANTES_DA_PROXIMA_MS`), inclusive na saida
    `dar-lugar` das telas com coreografia propria. **A curva vai no keyframe do trecho que se move, nunca
    no efeito inteiro**: com `easing` na animacao toda, o trecho de espera era deformado e a tela nova
    surgia com a anterior ainda a 85% (os dois titulos se cruzavam, apontado pelo usuario).
  - **Nada se reajusta depois de chegar** (pedido do usuario nas tabelas de Lancamentos: "ela da um zoom e depois
    volta [...] como se estivesse ajustando a posicao de cada um"). Eram tres coisas, e as tres valem para toda
    tela:
    - peca com mais de 720px de largura sobe sem zoom (`escalaDeEntrada`, testada): 2% numa linha de 1.400px
      mexiam 14px nas pontas;
    - `alinharAoPixel` (`utils/alinhamentoAoPixel.ts`) encosta cada peca no pixel inteiro antes de animar
      (`position: relative` com menos de 1px). A altura das linhas e fracionada, o navegador arredonda a camada
      animada e, ao desfaze-la, cada texto pulava ate 1px para um lado. **Na horizontal a peca vai sempre para o
      pixel da esquerda** (`deslocamentoAteOPixelAEsquerda`): empurradas 0,5px para a direita, as linhas de
      "Últimos lançamentos" transbordavam a caixa da tabela e ela ganhava uma barra de rolagem com 1px de curso
      (apontado pelo usuario: "não tem mais para onde ir");
    - a peca dura 200 ms, e a curva termina junto com o movimento: a mola de 440 ms passava mais da metade do tempo
      parada, e a troca de suavizacao da letra no fim aparecia sozinha, linha por linha.
    Recusado: `will-change` nas linhas para manter a camada. Tira a nitidez do texto parado e o fundo opaco cobre o
    risco entre as linhas.
  - Sob movimento reduzido nada disso acontece: a tela aparece pronta e sai sem copia.
- **Regras de toda animacao** (auditoria pedida pelo usuario: "ter a certeza que todas as animacoes estao
  corretas"). As quatro sao automaticas; animacao nova so precisa nao fugir delas.
  - **Nada anda com a tela escondida.** As animacoes em CSS ficam pausadas enquanto a onda espera
    (`data-onda-tela`) ou a tela anterior sai (`segurarAnimacoes`, `data-animacoes-em-espera`), e as de dentro de
    uma peca partem junto com ela (`acertarAnimacoesComAOnda`). Antes, as cascatas de Relatorios, Configuracoes,
    Agenda e "Posso comprar?" gastavam de 40% a 92% do movimento invisiveis.
  - **Nada se reposiciona no fim.** `alinharNaChegada` (ligado no `Aplicacao`) ouve o `animationstart` do documento
    e alinha ao pixel tudo o que sobe, cresce ou esmaece, inclusive modais, listas e o painel do sino.
  - **Grafico entra pelo `RevelarGrafico`**, e nao pela animacao do Recharts, que roda pelo codigo da pagina:
    aparecia 77% a 92% pronta e congelava com o antivirus. E uma janela que desliza com o conteudo parado dentro
    (dois `transform` opostos), para a direita ou, nas barras, de baixo para cima. As series recebem `{...animacao}`,
    que deixa o Recharts mover so quando o dado muda. Excecoes: `GraficoHistoricoPreco` e `GraficoSimulacao`, com
    coreografia propria e fora da carga da pagina.
  - **Nao anime elemento cujo `display` depende de `@container`**: a cada quadro o navegador reavalia a regra e
    reinicia a animacao. O "Depois disso" da Agenda era cancelado umas 40 vezes e aparecia 1,4 s depois do painel;
    quem anima agora e o `.blocks`.
  - Barra que enche usa `scaleX`, nunca `width` nem `clip-path` (que param com a pagina travada).
- **O titulo da tela fica na linha horizontal do "Dashboard" do menu, em toda tela** (pedido do usuario):
  as duas alturas saem dos mesmos tokens. Toda tela comeca pelo `CabecalhoPagina`, sem nada acima nem
  margem propria.
- **Tela de ferramenta cabe inteira na janela, sem rolagem, a partir de 1100px** ("Posso comprar?",
  Lancamentos, Agenda): `.tela` com a altura da janela menos header e respiros (`min-height` e
  `margin-bottom` negativa; em Lancamentos `height`, ver abaixo) e os blocos dividindo a sobra com `flex: 1`. Confira a 1920x903, 1536x730,
  1440x800, 1366x650, 1280x720 e 1180x820: `scrollHeight` menos `innerHeight` tem que dar zero. Telas de
  lista (Dashboard, Faturas, Relatorios) rolam.
- **O espaco e dividido, nao sobra**: blocos lado a lado comecam e terminam na mesma linha, e a altura que
  sobra vai para quem a usa, nunca para um vazio embaixo de uma coluna. Excecao pedida pelo usuario: o
  painel da Agenda sem mais nada no mes encolhe (ver Agenda). O arranjo e o mesmo antes e depois de haver
  dados, para nada pular.
- **Ritmo vertical**: `--space-5` entre os blocos de uma tela e `--space-4` entre o titulo de uma secao e
  o conteudo.
- **Esqueleto so na primeira carga** (`carregando && !dados`). Trocar periodo, cadastrar, editar ou
  excluir mantem os numeros (com `.refreshing`), para os valores rolarem e a contagem nao recomecar. Por
  isso **rotulos de conteudo seguem `data.dataInicial`/`data.dataFinal`, e nao o periodo selecionado**.
  Excecao: em Lancamentos, trocar de pagina mostra o esqueleto na altura que a lista tinha.
- **Filtro de tela vai na linha de acoes do `CabecalhoPagina`; filtro de bloco, no cabecalho do bloco**,
  com `tamanho="sm"` para igualar ao `Botao`. Compras parceladas e Metas tem busca, cartao (so compras),
  situacao e ordenacao, nessa ordem, aplicados em memoria (`consulta.ts`, busca sem acento por
  `normalizarBusca`), so com item cadastrado. Abaixo de 600px a acao principal vem antes dos filtros,
  trocada no JSX (`useFiltrosEmpilhados`), e nao com `order`, para o Tab seguir a tela.
- **`ResultadoFiltros`** mostra a contagem e "Limpar filtros" so com filtro ativo e resultado; a contagem
  vai tambem para um `role="status"` sempre montado, e limpar leva o foco para a busca.
- **Detalhe horizontal a partir de 1100px** nos detalhes de investimento, meta e recorrente (`Modal`
  `xl`): a coluna do historico leva `contain: size` e rola dentro da altura da coluna esquerda
  (`useIndicadoresRolagem`). Abaixo de 1100px tudo empilha.
- **O modal abre e fecha no centro, rapido e visivel** (pedido do usuario, duas vezes "mais marcante"):
  abre de 40px abaixo e 0,9 com `--ease-spring` e o conteudo em cascata; fecha descendo ate 0,92 com
  `cubic-bezier(0.4, 0, 0.2, 1)` (com `--ease-in` parecia corte seco). No celular e a folha que sobe. **Nao
  reintroduza o modal crescendo do cartao ou da linha clicada**: foi recusado ("abre no meio e fecha no
  meio"); so a chegada pelo aviso em Metas ainda cresce do cartao. O elemento clicado continua marcado
  (`data-origem-ativa`, por `elementoDeOrigem`). **A saida e uma copia**: os detalhes devolvem `null` ao
  fechar, entao a `SaidaAnimada` do `Modal` clona o overlay, copia rolagens e campos e anima a copia
  (`movimentoDoModal.ts`), `inert` e abaixo do `--z-modal`. Overlay ainda conectado no microtask e o
  ensaio do `StrictMode`, e a copia e descartada.
- **Travar a rolagem nao mexe na pagina**: `useTravarRolagem` poe `scrollbar-gutter: stable` no `html`
  (sem isso a pagina andava 5px e tremia no fechamento).
- **Registro embutido, nunca segundo modal**: dois paineis disputariam a trava de Tab e o Escape. "Editar"
  e "Excluir" fecham o detalhe antes de abrir o seguinte.
- **Modal de detalhe le pelo id, nao por retrato**: guardar o objeto deixaria o modal com dados velhos.
- **Lista com rolagem propria e valores a direita** (cronograma, historicos, categorias expandidas):
  esmaecimento so do lado em que ha mais (`data-acima`, `data-abaixo`), parada de Tab so quando rola,
  `overflow-x: hidden`, e a barra de rolagem no respiro lateral do cartao (a lista avanca `--space-3` +
  `--scrollbar-size` e devolve o `--space-3` em `padding`). `--scrollbar-size` e a largura do
  `::-webkit-scrollbar` do `global.css` — mudam juntas. Meca sempre pelo `useIndicadoresRolagem`.
- **Popover e painel que fecham ao clicar fora usam `useCliqueFora`**, com as areas que contam como dentro
  (por ref ou seletor, porque listas vao para portal). O Escape fica em cada componente, porque cada um
  devolve o foco a um lugar. Lista em portal acompanha o gatilho por `useReposicionarPopover`.

## Acessibilidade

- `LayoutAplicacao` abre com "Pular para o conteúdo" (`.skip-link`), que leva ao `<main id="conteudo">`
  (`tabIndex={-1}`).
- **`Modal` prende o Tab e devolve o foco a quem o abriu.** Quem abriu e lido **no render**, nao em
  efeito (depois o `autoFocus` ja moveu o foco). O foco so volta quando o painel saiu do DOM (o
  `StrictMode` ensaia desmontar). **Se quem abriu ja nao existe, o foco vai ao `<main>`** com
  `preventScroll` — caso do "Novo lançamento" do header, que some em `/lancamentos`.
- **Quem abriu pode sumir depois**: `devolverFoco` (`utils/foco.ts`) vigia com um `MutationObserver` —
  elemento removido leva o foco ao `<main>`, elemento reinserido o recebe de volta. A vigia termina
  quando o foco vai a outro lugar, no primeiro clique ou em `ESPERA_MAXIMA_RETORNO_FOCO_MS` (cobre os
  15 s do `clienteHttp`).
- **O drawer do menu se comporta como o `Modal`**: foco em "Fechar menu", Tab preso
  (`manterTabDentro`), retorno a quem abriu — lido no efeito, porque nada no drawer tem `autoFocus` — e
  so se o foco ainda estiver no drawer ou no `body`. O `LayoutAplicacao` fecha o drawer ao sair da faixa
  de tablet.
- Formulario marca obrigatorio no rotulo e, ao reprovar, leva o foco ao primeiro
  `[aria-invalid="true"]`.
- Controle que some ao ser clicado leva o foco a um destino explicito (controle seguinte da mesma
  linha, busca, titulo do painel) — nunca deixa cair no `body`.

## Formularios

**Todo campo de dinheiro e `CampoValor`**, nunca `CampoTexto` com prefixo. **Os dois ultimos digitos
sao os centavos**: digita-se so numero, e "1", "150", "155083" viram "0,01", "1,50", "1.550,83" a cada
tecla. Virgula, ponto e letra sao ignorados; teclado `inputMode="numeric"`, exceto o saldo da conta
(`permitirNegativo`), em `decimal` para o hifen alternar o sinal.

- O estado continua a string formatada ("1.550,83" ou vazia), lida por `interpretarEntradaValor` como
  reais — o numero que a API recebe. Nao troque o estado por centavos inteiros sem mudar os onze
  formularios e o contrato juntos.
- A edicao e a funcao pura `editarEntradaMonetaria` (`utils/mascaraValor.ts`): recebe texto anterior,
  texto bruto, cursor e `inputType`. A formatacao ancora na direita e o cursor e reposto pelos digitos a
  sua direita. Apagar um separador apaga o digito vizinho (Backspace o anterior, Delete o seguinte), pelo
  `inputType` no `onChange` — no Android o `keydown` chega como "Unidentified". Zero digitado mostra
  "0,00"; zero por exclusao esvazia. Limite: 14 digitos (`DIGITOS_MAXIMOS_ENTRADA_VALOR`, o
  `NUMERIC(14,2)`), e a tecla excedente e recusada. Colar com o campo vazio ou todo selecionado cola o
  valor ("R$ 1.500,50", "1500.50", "1,500.50"; `centavosDoValorColado`); no meio, so os digitos.
- Inteiro (dia, ultimos digitos) passa por `apenasDigitos`.
- **Sugestao recente do navegador pinta a moldura inteira.** O Chrome pinta `:autofill` so no
  `<input>`, e a moldura `.control` tem respiro lateral, entao o campo ficava azul so no meio.
  `Campo.module.css` segura o fundo do `<input>` transparente (transicao de 600000s, porque o
  navegador aplica a cor com `!important`) e pinta a `.control` de `--accent-soft` por `:has()`, com
  as regras de `:-webkit-autofill` e `:autofill` separadas (seletor desconhecido derruba a lista). Vale
  para `CampoTexto`, `CampoValor` e `AreaTexto`. Campo com lista propria (`BuscaGlobal`) leva
  `autoComplete="off"`, senao abria um segundo menu por cima do nosso.

**O frontend e o unico lugar que valida campo e filtro** (decisao do usuario, PRM-72). O PrismaAPI so
aplica regra de negocio: nao confere nulo, formato, tamanho, faixa nem periodo invertido, e o que chega
errado vira "Conflito de Dados!" do banco ou `500`. Todo campo obrigatorio e cobrado no formulario antes do
envio, e todo campo novo leva a regra aqui no mesmo trabalho, com teste em `utils/validacao.test.ts`. Filtro
se garante por construcao: opcoes fixas no seletor, `min`/`max` no `SeletorData` (o inicio nunca passa do
fim) e campo invalido fora do pedido (`paraFiltro` da simulacao). Toda data passa por `erroData`, que cobra o
preenchimento, recusa o futuro onde ele nao cabe e para em `DATA_MAXIMA` (2100, tambem o `max` padrao do
`SeletorData`): uma data de cinco digitos no ano ja derrubou o `GET /faturas`.

**Validacao: `useValidacaoFormulario`**, com as regras de `utils/validacao.ts` (`erroTexto`,
`erroValor`) e os limites de `constants/validacao.ts`.

- Os limites sao os do banco: `limitesTexto` repete os VARCHAR, e `DIGITOS_INTEIROS_MAXIMOS_VALOR` e
  `CASAS_DECIMAIS_MAXIMAS_VALOR`, o `NUMERIC(14,2)`. Campo novo com limite entra aqui e no banco no
  mesmo trabalho. Excecao: `limitesTexto.observacoes` (500) e regra de produto sobre coluna `TEXT`.
- Quando o erro aparece: nada durante a primeira digitacao; ao sair de um campo preenchido e invalido,
  aparece; dali em diante acompanha cada tecla. Obrigatorio vazio so e cobrado no envio. Passar do
  limite de caracteres acusa na hora.
- Os erros sao recalculados dos valores a cada render; o hook guarda so quais campos podem mostrar o
  seu. Depois de um envio que nao fecha o formulario (registro de preco da meta), chame `reiniciar()`.
- Texto livre nao usa `maxLength` (corta texto colado sem avisar): o `CampoTexto` recebe
  `limiteCaracteres` e mostra contador a partir de 80%. `maxLength` so em formato fixo.
- Dinheiro nao passa pelo `Number` cru (aceitaria "1e5" e "0x10"); "12abc" diz "precisa ser um
  número", nunca "informe o valor".

## Header, periodo e busca

- **O header tem miolo com a caixa do conteudo**: a faixa vai de ponta a ponta, mas os controles ficam
  num `.inner` com o mesmo `max-width: var(--content-max)`, `margin-inline: auto` e `padding-inline` do
  `.container` do `LayoutAplicacao`. Barra fixa nova repete o arranjo.
- **Sidebar e area principal dividem as mesmas linhas.** A marca da sidebar tem a altura do header mais
  1px de borda, e anula o `padding-inline` da sidebar com margem negativa, para as duas bordas formarem
  uma linha so. O centro do primeiro item do menu coincide com o centro do titulo da tela: o
  `padding-top` do `.nav` sai de `--content-padding-top`, `--page-title-line` e `--nav-item-height`, e o
  respiro do conteudo le `--content-padding-top` — nada de valor solto. O item usa `--nav-item-height`
  como altura minima (o `max()` do token cede ao `--tap-size` no toque).
- **O hover do menu e uma pilula**: fundo num `::before` que cresce de 96% a 100% com `--ease-spring`,
  icone e rotulo deslizam 2px; recolhido, o icone cresce 10%. O subitem desliza so o texto (num `span`).
  O ativo usa a mesma pilula em `--accent-soft`. O botao de recolher divide os seletores. Sob movimento
  reduzido so a cor muda.
- **Ordem do header**: busca, sino, tema e "Novo lançamento".
- **Periodo do dashboard** (`SeletorPeriodo`, so no dashboard): setas para um mes de cada vez,
  deslocando a janela inteira; o painel guarda os atalhos ("Últimos 3 meses", "Este ano") e o intervalo
  proprio com dois `CampoSelecao` de mes. As setas param no mes corrente e no mes mais antigo de
  `MESES_PERIODO_PERSONALIZADO`, encostando na borda em vez de passar, com `aria-disabled` (nao
  `disabled`, que tiraria o foco). O periodo vive no `ProvedorPeriodo` (`usePeriodo`), em memoria, e nao
  vai para a URL; recarregar volta ao mes corrente. Se um dia precisar sobreviver ao reload, o caminho e
  `localStorage` com `prisma:*`.
- **Rotulo segue o recorte**: fora do mes corrente, "Saldo atual" vira "Saldo no fim de agosto de
  2026"; num intervalo, "Receitas do mês" vira "Receitas do período" e a variacao e "em relação ao
  período anterior" (janela de mesmo tamanho imediatamente anterior). Os componentes recebem o
  substantivo (`substantivoPeriodo`) e o texto pronto por prop.
- **O header cede o que a tela ja tem** (`pageOwnsControls` no `Cabecalho`): em Lancamentos somem a
  busca global e "Novo lançamento", e a tela renderiza a propria busca no `EspacoCabecalho` por portal
  (o estado continua da tela). Abaixo de 900px o campo volta para a tela. Ceder so vale com substituto.
- **Busca global** (`BuscaGlobal`): procura em lancamentos, categorias e contas; lancamento abre
  `?editar=<id>`, categoria `?categoria=<id>`, conta `?conta=<id>`, e a ultima linha `?busca=<termo>`,
  todos em `/lancamentos`. Ignora acento (`normalizarBusca`). Categorias e origens vem do `useCatalogo`
  (ver abaixo), ativado no primeiro foco. Lancamentos vao ao servidor com `?busca=` e `tamanho` igual ao
  limite de sugestoes (5), com `ESPERA_ENTRE_TECLAS_MS` (250 ms, `constants/aplicacao.ts`) entre teclas.
  Chegar pela busca reseta os filtros da tela antes de aplicar o da URL.
- **Catalogo em cache** (`hooks/useCatalogo.ts`): categorias e origens (contas e cartoes) ficam em
  memoria para a sessao, divididas por Lancamentos, Recorrentes, Compras parceladas, Orcamento
  (`useCategoriasDoTipo('DESPESA')`) e busca global. Categorias carregam uma vez, porque o app nao as
  edita; origens recarregam quando a versao de `origensAlteradas` muda — `contaService` e
  `cartaoService` chamam `origensAlteradas.marcar` ao criar, editar e excluir. Gravacao nova que mude
  `/contas/origens` passa pelo mesmo `marcar`. Pedido que falha sai do cache, para a proxima tela tentar
  de novo.

## Dashboard
- **O card de fatura passa para a seguinte quando a do mes ja esta paga**: no mes corrente, com a fatura
  que fecha no mes `PAGA`, o servidor devolve a do mes seguinte (`FaturaResponseDTO.mes`) e o rotulo vira
  "Fatura de Dezembro de 2026". Pedido do usuario depois de ver "R$ 0,00 — Vence em 5 de Dezembro".
- **"Livre para gastar" e uma faixa entre o painel de saldo e os quatro blocos** (PRM-73), so no mes
  corrente exato. A esquerda tres linhas, na ordem pedida: "Dias que faltam no mês", "Dá para gastar por
  dia" e "Livre para gastar até 31 de Dezembro" (os dias contam hoje); a direita a conta por extenso, a
  barra, a legenda e "Entenda a conta".
  - **Cada numero leva o nome escrito junto, e nada fica apertado** (24 imagens ate aqui). Recusados: os
    numeros empilhados num canto ("muito junto"), o anel com "18 dias" ("18 dias o que"), a conta apagada
    no rodape, faixa numa linha so, cartao ao lado do saldo, degraus e duas barras.
  - **O valor livre segue o limite de gastos, e nao o saldo** ("se ele gastar tudo, ano que vem fica sem
    nada"): "Limite de Dezembro − Já gastou − Ainda vai sair = Livre", com nota que leva a Configuracoes. O
    gasto conta na data da compra, inclusive no credito; a parcelada conta uma parcela por mes. Com `regra`
    `SALDO` volta "Saldo de hoje + A receber − Comprometido", e a fatura desconta no vencimento. Os textos
    saem de `contaDoLivre.ts`.
  - **A explicacao abre numa janela** (`ModalContaDoLivre`): recusados o "?" de 14px ("muito dificil de
    ver") e o texto em duas colunas na faixa; por isso o hover do botao e cinza, nao `--accent`.
  - Trecho zerado nao aparece, cada item leva a tela dele, passar o mouse apaga os outros trechos, e acima
    do limite o titulo vira "Passou do limite de Dezembro" em vermelho. Trocar de mes recolhe a faixa
    (`grid-template-rows`). Ela se arruma pela propria largura (container queries).
- **Convite da Retrospectiva** entre o titulo e o painel de saldo (ver Retrospectiva).
- **A janela dos graficos nao e sempre o periodo**: mes unico desenha os cinco anteriores como contexto.
- **O patrimonio fica no painel de saldo, abaixo da variacao** (`DashboardResponseDTO.patrimonio`): e
  estoque, nao fluxo, numa faixa propria em `--surface-muted`.
- **Graficos em `.chartArea` absoluto** (painel de saldo e "Entradas e saídas"): solto no fluxo, o
  `ResponsiveContainer` crescia com o painel e nao deixava encolher (card preso em 479px, apontado pelo
  usuario). A linha do painel de saldo nao tem margem lateral e o primeiro e o ultimo mes ancoram pela
  borda (`RotuloMesNaBorda`).
- **"Últimos lançamentos" tem a coluna "Forma de pagamento"** (icone e rotulo, entre Conta e Data) e um `Selo`
  neutro ao lado do nome com a parcela ou a recorrencia (`seloDoLancamento`: "Parcela 2/3", "Recorrente"), a
  "ideia 3" entre tres, pedida porque sobrava espaco entre Situacao e Valor. Recusadas: so a coluna (a 1) e a
  forma numa segunda linha embaixo da descricao (a 2). Com a coluna a tabela nao cabe abaixo de uns 1.300px de
  janela, e ai vira a lista compacta, que leva a forma na linha da data e o selo junto da categoria.
- **"Gastos por categoria" nao estica a linha**: `manterAlturaAoExpandir` guarda a altura recolhida e a
  lista rola dentro dela. Abaixo de 1200px, empilhados, volta a crescer.

## Lancamentos e saldo
Regras aplicadas pelo PrismaAPI; o frontend apresenta.

- **O saldo total so conta o que e do total.** Receita e despesa em conta fora de `incluirNoTotal` nao
  mexem nele, nem despesa em vale; transferencia so pesa quando cruza a fronteira do total. **Compra e
  parcela no cartao de credito so saem da conta quando sao pagas** (pagamento da fatura ou da parcela, que
  debita a conta de pagamento); a projecao desconta a compra futura na data dela e a parcela no
  vencimento. Dashboard, relatorios e previsao contam igual.
- **Gravar um lancamento mexe no saldo da conta**: o servidor aplica, desfaz e reaplica o efeito de todo
  lancamento `PAGO` ao criar, editar e excluir; `PENDENTE` e `AGENDADO` nao mexem. O saldo de um mes
  passado e reconstruido a partir do de hoje, e a variacao compara com a janela anterior de mesmo tamanho.
- O contrato de escrita e `LancamentoRequestDTO`, com ids (`idOrigem`, `idCategoria`, `idContaDestino`).
  Erro de regra chega como `ErroApi`, com a mensagem do servidor no toast.
- **Transferencia nao e receita nem despesa**: `categoria: null`, fora do `resultado` e de
  `gastoPorCategoria`; a tela de Transferencias esconde categoria.
- **A forma de pagamento sai da origem**: origem em cartao esconde "Forma de pagamento" e envia
  `CARTAO_CREDITO`. O PrismaAPI recusa com `422` a combinacao errada, categoria do lado errado, cartao de
  debito como origem e `PAGO` com data futura; data futura com "Concluído" troca na hora para "Agendado"
  (`comNovaData` e `concluidoNoFuturo`, em `components/lancamento/situacaoPelaData.ts`, testadas, usadas
  pelos formularios de lancamento e de transferencia).
- **Na receita, "Situação" divide a linha com Valor e Data** (`.trio`); na despesa no cartao nao, porque
  la Situação so aparece depois de escolher o cartao e subir o campo reorganizaria o formulario.
- **A pagina tem o tamanho da tela, e nao rola**: a partir de 1100px cada pagina traz so os lancamentos que
  cabem na altura, ate 8 na tabela e 4 nos cartoes (`TAMANHO_PAGINA_LANCAMENTOS*` sao o maximo), entao
  1366x650 mostra 4 linhas e 1180x820, 3 cartoes; abaixo de 1100px sao sempre 8. Escolha do usuario: a
  "ideia 1" entre quatro (com 8 fixas a tela rolava de 94px a 592px abaixo de 1920x903). Recusadas: o topo
  enxuto com o resultado na paginacao, a lista rolando dentro do cartao e as 8 linhas compactas de 36px.
  - **Como se mede**: `.tela` tem `height` (com `min-height` a altura era indefinida, o cartao crescia com as
    linhas e a medida encolhia um pedido por vez), o cartao e a lista tem `min-height: 0`, e a altura da
    lista e o espaco livre. `useItensQueCabem` a observa (`ResizeObserver` e `MutationObserver`) e
    `itensQueCabem` (testada) faz a conta: a linha da tabela tem a altura de `--altura-linha-lancamento`
    (registrada por `@property`, celula sem `padding` vertical) mais a borda; o cartao e medido pelo
    `[data-conteudo-cartao]`, que nao estica. Antes da primeira linha valem as estimativas de
    `constants/lancamento`. A lista existe tambem durante o esqueleto e a paginacao reserva o seu lugar, para a
    primeira medida ja ser a certa: o pedido espera a medida e sai uma vez so.
  - **A vista vem marcada nos dados** (`PaginaDaVisao.visao`), e nao deduzida do tamanho: com 4 linhas na
    tabela, "4 itens" deixava de querer dizer cartoes. Tabela que nao cabe na largura fica marcada por largura
    (`cabeNaLargura` do `useTabelaCabe`, que so cresce): o "cabe" de cada conteudo se reinicia a cada pagina e,
    ligado ao tamanho do pedido, faria um laco de pedidos. `GET
  /lancamentos` recebe `pagina`, `tamanho`, `ordenacao`, `direcao` e os filtros e devolve
  `PaginaLancamentosResponseDTO` com `quantidadeTotal`, `quantidadePaginas` e `resultado` do filtro inteiro
  (o contador e o "Resultado do período" saem dai, nao da pagina).
- **Busca, periodo, tipo, categoria, conta, situacao e ordenacao vao para o servidor** pelo
  `paraFiltroDoServidor` (testada): o tipo da rota vale mais que o filtro, o atalho de periodo vira datas
  e o vazio nao vai. A busca espera `ESPERA_ENTRE_TECLAS_MS`, mas limpar vale na hora.
- **Mudar filtro, busca ou ordenacao volta para a pagina 1**: a posicao e guardada como o primeiro
  registro (`inicio`) junto da chave do filtro, entao trocar de visualizacao mantem o mesmo lancamento no
  topo. Salvar ou excluir recarrega a mesma pagina; se ela ficar vazia, volta para a ultima que existe.
- **Paginas numeradas** (`Paginacao`, escolha do usuario): "1–8 de 279", anterior, numeros com
  reticencias (`paginasVisiveis`: primeira, ultima e vizinhas, sempre a mesma quantidade) e proxima;
  abaixo de 600px vira "Página 2 de 12". Reticencias a partir de 7 paginas (com 7 todos apareciam e
  destoava). Setas nas pontas com `aria-disabled`, atual com `aria-current`, resumo em `aria-live`. Trocar
  de pagina rola ate o topo da lista e leva o foco a ela.
- **A partir de 1100px a linha da lista encontra a do menu**: o cartao estica ate o `border-top` do rodape
  do `MenuLateral`, a `Paginacao` fica fora do cartao na faixa do botao de recolher o menu, e pagina cheia
  divide a sobra entre as linhas (`.preencher`, `.preencherCartoes`); a ultima pagina nao estica.
  **Com uma pagina so a faixa continua reservada** (a `Paginacao` devolve `null`, entao entra o `div` vazio
  de `.paginacao`): sem ela o cartao esticava ate o fim da janela e as linhas de uma pagina cheia passavam de
  58px para 65px. Foi o defeito de excluir um resultado da busca e a lista cair de duas paginas para uma.
- **Cada registro tem altura fixa, para nenhuma pagina rolar**: nota gerada e observacao vao na linha da
  data e da conta (cartoes) ou numa linha abaixo da descricao (tabela), em `--lh-snug`, e descricao,
  categoria e conta levam `.umaLinha` (`line-clamp` 1). Verificado pagina por pagina nas quatro telas, de
  1280 a 1920px de largura.
- **A linha de filtros nao quebra a partir de 1280px** (quebrar descia a lista e a tela rolava): o
  `FiltrosLancamentos` mede a linha (`medidaFiltros.ts`) e escolhe entre largura da maior opcao, largura
  justa (`.controlsJustos`) e sem icone (`.controlsSemIcone`), passados ao `CampoSelecao` por variavel CSS.
  O "Ordenar por:" dos cartoes fica na linha dos filtros quando cabe, senao na do alternador.
- **Tabela so quando cabe; senao, cartoes** (`useTabelaCabe`, ver Interacao). O `AlternadorVisualizacao`
  guarda a escolha em `prisma:transactions-view` e tem o indicador medido na largura da opcao.
- **Trocar entre tabela e cartoes e animado, em duas fases**: o conteudo atual sai, so entao a preferencia
  muda e a pagina do outro tamanho e pedida; a visualizacao exibida segue a vista dos dados que chegaram
  (`visualizacaoDosDados`), sem esqueleto, e o novo entra em cascata. A caixa da tabela tem `overflow-y: hidden`
  (sem isso uma barra de 10px piscava). Sob movimento reduzido a troca e direta.
- **Filtros de categoria e conta saem do catalogo** (`useCatalogo`), e nao dos lancamentos carregados.
- **Clicar na linha abre o lancamento, sem zona morta**: so a `LinhaTabela` tem `onClick`; na coluna de
  acoes quem para a propagacao sao os botoes (`soNoBotao`), nunca a celula. Antes acima e abaixo do texto
  nada acontecia e o usuario clicava duas ou tres vezes.
- **`?editar=<id>` busca pelo id** (`GET /lancamentos/{id}`) quando o lancamento nao esta na pagina.
- **Lancamento gerado nao se edita nem exclui** (`ehLancamentoGerado`; `PUT`/`DELETE` respondem `409`):
  a despesa de pagamento de parcela (`parcela`, leva a `/parcelamentos?compra=<id>`) e a transferencia de
  aporte ou resgate (`investimento`, leva a `/investimentos?investimento=<id>`; no resgate o `idOrigem` e o
  investimento). Lapis e lixeira dao lugar ao botao que abre a origem. O lancamento de recorrente
  (`recorrente`, nota "Recorrente — Mensal") continua editavel.

## Contas, cartoes, faturas e parcelamentos
Telas `/contas`, `/cartoes`, `/faturas` e `/parcelamentos`. Contas e cartoes sao cadastro; faturas e
parcelamentos sao leitura calculada, exceto o cadastro da compra.

**Contas e cartoes**

- Contas so tem dinheiro do dia a dia (`CORRENTE`, `SALARIO`, `OUTRA`). Dinheiro guardado e investimento.
- **Um cadastro so para os quatro tipos de cartao.** Credito tem limite e datas de fatura, debito aponta a
  conta, vales tem saldo proprio. Campos de credito passam por `ehCartaoCredito`, que estreita o tipo —
  nunca `card.limiteCredito!`. O formulario so envia os campos do tipo escolhido.
- **Excluir nao apaga historico.** Conta ou cartao com lancamentos, recorrentes ou compra parcelada devolve
  `409` sugerindo inativar. Inativo sai do saldo total e dos seletores, mas o passado continua legivel
  (`listarOrigens()` filtra por `situacao`, `buscarOrigem(id)` busca em tudo).
- **A barra de limite usa as faixas de `constants/cartao`** (ambar a partir de 70%, vermelha a partir de
  90%), independentes do percentual do aviso: a barra descreve o cartao; o aviso, o que o usuario quer
  saber. `limiteComprometido` nao e gravado: e a soma das faturas nao pagas, inclusive futuras.

**Faturas**

- **Fatura e derivada** das despesas no cartao e das parcelas. O ciclo vai do fechamento anterior
  (exclusivo) ate o deste mes (inclusivo). **A fatura leva o nome do mes em que fecha.**
- **Quatro blocos**: "A pagar", "Fatura atual", "Próximas faturas" e "Faturas anteriores". `VENCIDA` fica
  em "A pagar" so dentro de `DIAS_HORIZONTE_AVISOS` (15 dias) e depois passa para anteriores com selo
  neutro: sem registro de pagamento, e tratada como paga.
- **Fatura aberta quitada diz "Paga até agora" e nao sai de "Fatura atual"** — ainda recebe compras. A
  situacao do contrato continua `ABERTA`; so depois do fechamento vira `PAGA`.
- **`total` e o tamanho; `valorRestante` e o que se deve.** Somas de "quanto vou pagar" usam
  `valorRestante`.
- **Fechamento vem antes de vencimento, em toda tela.** As janelas de meses ficam no cabecalho de cada
  bloco, e o total ao lado do titulo soma o que esta a vista.
- **O servidor recebe so o recorte do passado** (`filtroFaturasDesde`): o futuro vem sempre inteiro,
  porque "Já comprometido" soma todas as futuras. Cartoes pede so a fatura atual (`filtroFaturasAtuais`).
  Cartoes e contas vem em pedido separado, para trocar a janela nao repetir o que nao mudou. O corte em
  memoria continua, para uma API sem o recorte funcionar igual.

**Compras parceladas**

- **Parcelas nao sao lancamentos**: vivem em `comprasParceladas` e entram nas faturas pelo calculo; as
  primeiras levam o valor arredondado para baixo e a ultima absorve a sobra. **Uma parcela e compra a
  vista** ("À vista (1x)", o formulario comeca nela).
- **"Falta pagar"** soma as parcelas por vencer; **"Fatura de Dezembro"** soma, de todas as compras, as
  parcelas nao pagas do mes mais antigo em aberto, e passa sozinho para a seguinte como o card do
  dashboard. O rotulo so leva o ano fora do ano corrente (quebrava a 390px). Nao volte ao "Total mensal em
  parcelas" pela `parcelaAtual`: deixava a compra a vista de fora e misturava dois meses.
- **"Atual" pisca** no cronograma (`pulsar` do `Selo`). **Quitar comemora uma vez, na transicao**
  (`useQuitacaoRecente`), pausada enquanto o cartao tem `data-origem-ativa`.
- **Todo cartao de compra tem a mesma altura** (`grid-auto-rows: 1fr`, valores ancorados na base); com uma
  coluna cada cartao volta a sua altura. A lista nao tem titulo visivel; a busca procura em descricao,
  categoria e cartao; ordenar por restantes deixa as quitadas no fim.
- **O cronograma abre num modal** (`ModalParcelasCompra`), ja rolado ate a parcela atual. Nao reintroduza
  a expansao do cartao (abria buraco na grade).
- **A barra de parcelas enche, e nao troca de cor**, com pulso so nos segmentos que mudaram.

**Pagamento antecipado**

- **Parcela pode ser marcada como paga antes de vencer** (`POST`/`DELETE
  /compras-parceladas/{id}/parcelas/{numero}/pagamento`). Continua na fatura, mas sai de `valorRestante`,
  do limite, do aviso e da previsao; parcela vencida ja e paga pela data (`409`). So a paga a mao que nao
  venceu mostra "Desfazer" (`pagamentoAntecipado`).
- **O cartao da compra nao tem botao de pagamento** — foi entregue e removido a pedido do usuario. A
  espera do `usePagamentoParcela` termina quando o dado novo chega (evita `POST` repetido).
- **A fatura inteira pode ser paga, so de dentro do modal** ("Já paguei esta fatura"): marca os itens que a
  fatura tem naquele momento; compra que entrar depois volta a contar. "Desfazer pagamento" limpa a fatura
  toda.
- **Pagar debita a conta de pagamento do cartao** (`CartaoResponseDTO.idConta`; sem ela, `409`). Cada
  parcela paga gera uma despesa `PAGO` nessa conta com a descricao seguida de `(n/total)`.

## Investimentos
Tela `/investimentos`, sob "Patrimônio".

- **Reserva, poupanca e previdencia sao investimentos, nao contas.** Ate a PRM-49 Contas tinha
  `EMERGENCIA`, `POUPANCA` e `PREVIDENCIA` e a previdencia era contada duas vezes. Nao reintroduza tipo de
  conta para dinheiro guardado. **A reserva de emergencia e uma marca, nao uma classe**
  (`reservaEmergencia`): e finalidade, nao produto.
- **Aqui nao se diz "patrimônio"** (esse e o do dashboard): "Valor atual", "Evolução da carteira",
  "Carteira".
- **Aporte, resgate e rendimento nao se misturam.** `APORTE` soma saldo e aportado; `RESGATE` tira dos dois
  na mesma proporcao; `RENDIMENTO` registra o saldo informado. `aportado`, `valorAtual`, `dataInicio` e
  `dataAtualizacao` sao leitura da serie, nunca gravados. Resgate nao passa do saldo (`422`).
- **Aporte e resgate podem mexer numa conta, opcionalmente**, gravando transferencia paga; "Nenhuma — Fora
  do Prisma" (no cadastro, "Nenhuma — Já estava investido") e o padrao. Excluir o investimento apaga as
  transferencias e devolve o saldo, e o dialogo diz isso.
- **Editar nao mexe em valor** (`AtualizarInvestimentoRequestDTO`); valor so muda pelo detalhe.
- **Formulario horizontal a partir de 1100px** (`Modal` `lgPlus`, quatro colunas), cabendo sem rolagem em
  1920x935.
- **O detalhe e onde o investimento vive** (`ModalDetalheInvestimento`): seletor "Aportar", "Resgatar",
  "Atualizar saldo" (curtos para nao quebrar a 390px), previa do saldo e do aportado.
- **Registrar no detalhe nao pisca: o registro voa ate o historico.** O corpo nao usa `.refreshing` (o
  recuo era lido como o modal fechando); o botao segura o carregamento ate o extrato novo chegar, sem
  `disabled`; a linha nova abre espaco e recebe a replica que sai do botao em arco (`VooMovimentacao`), e o
  `GraficoEvolucao` pulsa o ultimo ponto. O detalhe da meta repete o mesmo registro.
- **Onze classes de ativo** (`ClasseAtivo`), cada uma com token fixo; `POUPANCA` usa `--palette-12` e o
  icone `HandCoins` (o 6 e vermelho, lido como perda).
- **A curva vem das movimentacoes**, pronta do servidor; eixo Y com marcas redondas de `eixoDosValores`
  (o automatico do Recharts repetia "R$ 3,1 mil").
- **Rosca** (`GraficoAlocacao`): o miolo e uma caixa medida dentro do buraco — mexeu no tamanho ou no
  raio, refaca a conta. **Os dois graficos so dividem a linha com 1180px ou mais de conteudo** (container,
  nao janela: "Previdência privada" saia letra por letra). A legenda e de botoes: hover ou Tab mostra a
  classe no miolo, clique fixa. A fatia nao e parada de Tab.

**Acoes por quantidade** (PRM-54; ETF, FII e cripto continuam por valor ate o usuario pedir)

- Uma acao tem `codigo`, `quantidade` inteira, `precoMedio` e `cotacao`; o saldo e quantidade x cotacao.
  Cadastro por `POST /investimentos/acoes`; `POST /investimentos` recusa acao com `422`. O modo sai de
  `ehAcaoPorQuantidade`.
- O seletor vira "Comprar | Vender | Atualizar cotação" (`/compras`, `/vendas`, `/cotacoes`), sem tipo
  novo. Previas por `calculoAcoes`. Acao antiga por valor mantem o seletor antigo com aviso "Informar
  quantidade"; acao nao troca de classe (`422`).
- O cartao mostra "PETR4 — Petrobras" (`nomeDoInvestimento`), "100 ações — Preço médio R$ 32,55" e
  "Comprar".

## Orcamento, recorrentes e previsao
Telas sob "Planejamento": `/planejamento/orcamento`, `/planejamento/recorrentes` e
`/planejamento/previsao` (Agenda e "Posso comprar?" tem secao propria abaixo).

**Orcamento**

- **E recorrente e nao tem mes**: guarda categoria e limite, valido ate ser alterado; o consumo e por mes.
  Uma categoria tem no maximo um limite (`409`), e o formulario nem oferece as ja orcadas.
- **"Gasto fora do orçamento"** existe para a soma dos limites nao ser lida como o gasto do mes.
- **A projecao de ritmo tem piso** (`DIAS_MINIMOS_PROJECAO_ORCAMENTO`, dez dias). Navega por mes com
  `NavegadorMes`.

**Recorrentes**

- **Um cadastro so, de receita ou despesa** (`TipoRecorrente`), com secoes "Receitas", "Assinaturas" e
  "Despesas". "Custo mensal", vencimentos, aviso e previsao sao so de despesas (a previsao projeta receita
  pela media). Receita so entra em conta ou vale (`422` no lado errado).
- **Recorrencia normaliza para o mes** so no equivalente mensal do formulario (`ocorrenciasMensais`); as
  ocorrencias sao contadas no servidor, e a mensal guarda o dia de referencia (31 cai em 28/02 e volta).
- **"Lançar automaticamente"** grava em cada data um lancamento `PAGO` real na origem; no credito entra na
  fatura com a marca "Recorrente", e nao vai para Compras parceladas. Liga sozinho na despesa no credito e
  na receita com destino ate o usuario mexer; ligado, a categoria e obrigatoria (`422`).
- **"Repetir" no formulario de lancamento cria a recorrente** (`LancamentoRequestDTO.repeticao`); num
  lancamento que ja e de serie, o interruptor da lugar a "Esta receita se repete — Mensal".
- **Receita pode cair no vale** e move o saldo do vale, que continua fora do saldo total.
- **O "Como funciona?" do `Interruptor`** abre no lugar (`aria-expanded`), e nao como tooltip, que nao
  existiria no toque nem no teclado.
- **Pausar existe para nao apagar**: a pausada sai do custo e da previsao, e a despesa pausada diz "Você
  economiza R$ X por ano".
- **Raio-X das assinaturas** (PRM-75). So a categoria "Assinaturas" acompanha aumento (luz e agua variam
  e virariam alarme falso); as cobrancas sao os lancamentos ligados nos ultimos 12 meses, inclusive o solto
  com a mesma descricao e tipo, e a ultima mudanca ignora a cobranca isolada que voltou ao normal.
  - **Secao propria com o cartao da "ideia 9"** (o mesmo de Metas): "Por cobrança", "R$ X por ano", a
    variacao desde a primeira, a curva em degrau (`CurvaDoCartao`) com a regua e um selo com a leitura
    (`leituraDaAssinatura`). As outras despesas ganham so "R$ X por ano". Recusados: tabela, faixa vermelha
    de aumento, mes e ano lado a lado, regua do menor ao maior, barras por cobranca, numeros com grafico.
  - **Sem grafico, sem espaco vazio** (a "ideia 19"): a curva so aparece quando o valor mudou. Pausada, um
    quadro tracejado com "Retomar assinatura"; sem mudanca, as tres proximas cobrancas
    (`proximasOcorrencias`, a primeira pisca, ligadas por uma linha vertical) e, se nao lanca sozinha,
    "Ligar “Lança sozinha”". Recusados: o quadro tracejado com vao acima, a faixa cinza baixa e a curva
    prevista tracejada.
  - **A `BarraResumo` tem cinco itens**: custo mensal, custo por ano, entradas, "Aumentos em 12 meses" e
    proximo vencimento ("Ativas" saiu para caber).
  - **O detalhe copia o da meta** ("igualzinho"): valor e variacao, frase (`fraseDaRecorrente`), seis
    numeros, o `GraficoHistoricoPreco`, as cobrancas a direita e, no lugar de "Registrar preço", a proxima
    cobranca com "Pausar"/"Retomar". A receita fala em "recebimentos".
  - **O aviso `ASSINATURA_MAIS_CARA`** fica 30 dias depois do aumento, em "Pedem atenção", com quanto ela
    passou a custar a mais por ano, e leva a `?recorrente=<id>`.

**Previsao**

- **Parte do fim deste mes**: o "Resto de <mês>" (`restanteMesAtual`) soma agendados e pendentes,
  recorrentes sem lancamento, parcelas ate o fim do mes, a receita recorrente que ainda cai e o variavel
  proporcional aos dias restantes.
- **O gasto variavel e um resto**: media de despesa dos tres meses fechados menos a media das recorrentes.
  As parcelas pagas (que geram despesa) e o vale ficam fora da media, entao nada conta duas vezes
  (conferido no `MovimentosPrevistosService`).
- **Tudo o que e do cartao sai no vencimento da fatura** (PRM-71): parcelas, recorrentes no credito e a
  coluna "Cartão" (`comprasCartao`). "Variável" ficou so com o gasto em conta.
- **Aporte tem coluna propria** e empilha sobre a despesa no grafico. **A tela diz como foi feita**
  (`PrevisaoResponseDTO.base`).
- O eixo das barras usa `eixoRedondo` com 35% de folga, para a linha do saldo passar por cima. Tabela e
  lista saem de `linhasPrevisao`; zero aparece como traco. A faixa do mes de menor saldo segue o canto do
  card quando e a ultima linha (`calc(var(--radius-lg) - 1px)`).

## Agenda
Tela `/planejamento/agenda` (PRM-74). Responde em que dia do mes o dinheiro aperta: a Previsao so olha o fim
do mes. O calculo e do servidor (`GET /agenda?mes=`); a frase e os agrupamentos sao da interface
(`components/agenda/leitura.ts`, testada).

- **Arranjo escolhido entre oito imagens** (a "ideia 6" com o modal da 8): calendario a esquerda, com a
  resposta e quatro numeros no topo, e a direita um painel fixo no dia mais apertado. Recusados: painel que
  trocava de dia ao clicar, grafico do mes na largura toda, lista como extrato, calendario com balao e
  grafico pequeno no painel.
- **Clicar num dia abre o `ModalDoDia`**, uma linha do tempo (a "ideia 9" entre dez): quanto havia no
  comeco, um no por movimento com "Fica R$ X" e quanto sobrou. A cor conta o que o movimento e
  (`tomDoEvento`): verde entra, vermelho sai, amarelo pendente ou atrasado (atrasado deixou de ser
  vermelho). Cada no leva a origem, se a tela dela nao estiver oculta; as setas passam de dia sem fechar.
  Recusados: "Começou"/"Terminou" no respiro do modal ("muito simples"), linhas de ponta a ponta, tres
  numeros no topo e antes e depois com seta.
- **Os numeros do topo contam so o que falta** ("Você tem hoje", "Ainda vai receber", "Ainda vai pagar",
  "Sobra no fim do mês"), e a conta fecha; em mes passado e futuro contam o mes inteiro, no tempo certo.
- **A celula de hoje pode mostrar menos que "Você tem hoje"**: ja desconta o que esta em aberto e
  atrasado.
- **A cor e a palavra andam juntas**: `NEGATIVO` ("Vai faltar dinheiro no dia 22"), `APERTADO` e
  `TRANQUILO`. Com falta de dinheiro o destaque e o primeiro dia negativo, e nao o pior.
- **O bloco de baixo do painel e "O que mais pesa até o dia 31"** (escolha entre cinco imagens): as maiores
  saidas de hoje ao fim do mes, com o total no titulo, **uma barra so dividida em cores** e o percentual de
  cada conta num selo antes do valor (`parteDoTotal`), a "ideia 10". Recusados: barra propria por conta,
  barra como parte do total, regua com escala, percentual sem barra, "Outros dias de menor saldo", a linha
  do saldo, a diferenca para o pior dia, o menor saldo de cada semana e a folga.
- **O painel nao deixa espaco sobrando**: as listas de "O que mais pesa" e "Depois disso" sao `flex` em
  coluna com `wrap` e `overflow: hidden`; `useQuantosCabem` conta o que ficou na primeira coluna e "Outras
  N" soma o resto. Cada conta tem ao menos 48px (42px em janela baixa), pedido do usuario; o painel tem
  452px a partir de 1600px de janela.
- **Sem mais nada no mes, o painel encolhe** (pedido do usuario: "termina o dia com R$ 919,05 e depois um
  espaco inteiro em branco"; a "ideia 2" entre tres). Quando nao ha movimento depois do dia em destaque nem
  saida ate o fim do mes (`nadaMaisNoMes`, testada; nunca em mes fechado), o card do dia fica do tamanho do
  conteudo e embaixo entra o card "Até o fim do mês" com "Nada mais sai até 31 de Dezembro"
  (`tituloDoFimDoMes`), o saldo que fica e a nota do rodape. Recusados: so encolher o card, e manter a
  altura com um bloco vazio grande.
- **A celula se arruma pelo proprio tamanho** (container `dia`, `container-type: size`), e a tela cabe sem
  rolagem a partir de 1100px, inclusive em mes de seis semanas. Abaixo de 900px vira lista, so com os dias
  que tem movimento. **So os dias do mes aparecem no calendario** (os numeros soltos de fora foram
  recusados). O calendario e um `grid` acessivel (uma parada de Tab, setas, Home e End).
- O gasto do dia a dia fica fora do saldo, e a nota do rodape diz quanto costuma ser; sem receita
  recorrente, pede para cadastrar o salario. Doze meses para a frente e onze para tras.
- **Entrada e saida em onda pelos dias** (a "ideia 1" entre quatro em video). O esqueleto de 650 ms e o de
  "Posso comprar?", e a tela pronta nao sobe de novo no lugar dele. Os dias aparecem na ordem do mes, o dia
  em destaque acende um anel quando a onda passa, a resposta chega da esquerda e o painel da direita.
  Trocar de mes repete a onda. Na saida, `saidaDaAgenda` recolhe os dias do 31 ao 1 e tira o painel pela
  direita. Recusadas: semana a semana com a tela afundando, a onda a partir de hoje e so o conteudo
  aparecendo.

## Posso comprar?
Tela `/planejamento/posso-comprar` (PRM-71). Responde se uma compra cabe, a vista e parcelada, sobre o saldo
previsto. A conta e do servidor (`GET /simulacoes/compra`); a frase e da interface
(`components/simulacao/resposta.ts`, testada).

- **Arranjo escolhido entre onze imagens** (a "ideia 9"): os seis campos numa faixa no topo; no meio, o
  grafico na largura toda, com a resposta como titulo; embaixo, uma linha por forma de pagamento.
  Recusados: formulario em coluna estreita, resposta numa faixa colorida, grafico dividindo a largura e as
  formas em tabela.
- **Cada linha tem as mesmas cinco partes**: forma e quando o dinheiro sai; "Sobra em <mês>" (ou "Falta");
  a etiqueta da resposta; "Dá para gastar até"; e quanto usa do saldo ou do limite.
- **Nao se escreve "Cabe" na tela** (pedido do usuario): "Pode comprar dos dois jeitos", "Pode comprar em
  10x", "Pode, mas fica apertado", "Melhor não comprar agora"; etiquetas "Com folga", "Apertado" e "Não
  dá". `CABE`, `APERTADO` e `NAO_CABE` continuam sendo os nomes da API.
- **Sem preco a tela ja responde** "Quanto dá para gastar hoje", com o saldo previsto no grafico. **Quando
  nem sem compra sobra folga**, a resposta e "Sua previsão já fecha no vermelho" — "Sem nenhuma compra,
  Maio de 2027 fecha em R$ −4.366,95. Por isso não sobra nada para gastar hoje." — com o link "Ver na
  previsão" (a "ideia 2" entre tres; o usuario achou que a tela o acusava de uma compra que ele nem
  digitou). Abaixo do minimo sem ficar negativo, "Hoje não há folga para comprar" com o mesmo "Sem nenhuma
  compra". Os numeros estao certos: e o que a Previsao mostra.
- **A resposta vem antes dos numeros**: quando so uma forma tem folga, a frase explica por que a outra nao
  serve; se um mes ja ficaria negativo sem a compra, diz isso em vez de culpar a compra. Tres vereditos:
  com folga, apertado (abaixo de "Quero manter ao menos", guardado em `prisma:minimum-balance`) e nao da.
- **As marcas do grafico** (`MarcasDoGrafico`, num `Customized`) escrevem o nome na ponta de cada linha e
  poem um circulo com o valor no mes mais apertado. **O rotulo "Quero manter" foge das linhas e dos
  valores** (`lugarDoRotulo`): preso a direita, era riscado. A linha "Quero manter" so aparece perto das
  outras, para nao achatar a escala. O parcelado usa `--chart-7` (o ambar parecia alerta).
- **Nada rola a partir de 1100px**; a lista leva `overflow: hidden`, porque os algarismos escondidos da roda
  do `ValorMonetario` criavam uma barra de rolagem de 150px. O titulo da resposta usa `--fs-lg`, menor que
  o da pagina, a pedido do usuario.
- **Nada e gravado e nao ha botao de simular**: a resposta acompanha o que se digita
  (`ESPERA_ENTRE_TECLAS_MS`). "Cadastrar" abre o formulario que ja existe, preenchido; depois de gravar a
  simulacao e limpa, senao somaria a compra duas vezes. "Simular compra" no detalhe da meta leva
  `?meta=<id>`.
- **Movimento da tela** (pedido do usuario, "para ela nao ficar sem nada"):
  - **Entrada**: faixa de campos, grafico e formas sobem em cascata ja como esqueleto, que repete alturas
    e colunas da tela pronta. **O esqueleto do grafico e so a grade com um brilho, sem linha** (a "ideia
    2" entre tres em video): a linha cinza falsa aparecia sobre a tela escura antes dos paineis, e o
    usuario a leu como o grafico carregando antes do resto. Mudou a altura de uma linha de
    `FormasDePagamento`, mude a do esqueleto.
  - **O esqueleto fica pelo menos 650 ms** (`useEsqueletoVisto`), senao piscava. So ao abrir a tela.
  - **Chegada dos dados**: as linhas do grafico se desenham da esquerda para a direita e so no fim surgem
    os nomes e os circulos; nas formas, as partes chegam em cascata, os numeros contam e as barras enchem
    (aqui o `contarAoAparecer` vale numa lista porque sao os numeros-titulo).
  - **Troca de resposta**: o titulo antigo sobe e some e o novo entra de baixo; so o titulo diferente anima.
  - **A linha do parcelado abre e fecha** ao escolher ou tirar o cartao. **Passar o mouse numa forma
    destaca a linha dela** e apaga a outra (`data-destaque`; o `GraficoSimulacao` e `memo`).
  - **Saida** (`useSaidaAnimada('dar-lugar')`): uma copia da tela some e so depois a proxima aparece.
  - Sob movimento reduzido nao ha copia, tempo minimo, onda nem brilho.

## Retrospectiva do ano
Tela `/retrospectiva` (PRM-77). Conta o ano em cenas, em tela cheia, fora do `LayoutAplicacao` (como a 404,
dentro dos provedores e carregada sob demanda). O calculo e do servidor (`GET /retrospectivas/{ano}`);
quais cenas entram, o ano e o periodo do convite sao da interface
(`constants/retrospectiva/retrospectiva.ts`, testada).

- **Arranjo escolhido entre treze imagens: a "ideia 11"**, mistura da 8 com a 9 sobre a 2. A linha do
  saldo do ano ocupa a largura toda embaixo, em todas as cenas, e cada cena acende o pedaco de que fala; em
  cima, as barras de progresso com o nome de cada parte, clicaveis. O texto fica a esquerda, sem cartao.
  Recusadas: historias centradas com o grafico num cartao, a linha sozinha, indice de capitulos, cartao
  flutuante, painel de numeros a direita e a linha dentro de um painel.
- **Oito cenas, e a que nao tem dado nao aparece** (`cenasDaRetrospectiva`): abertura, o ano em tres
  numeros, o melhor mes (so meses fechados), para onde foi, o dia mais caro, o que voce concluiu,
  patrimonio e fechamento. Com menos de tres meses de lancamentos nao ha retrospectiva, e a tela diz por
  que. **Qual ano**: em dezembro, o proprio ano ate hoje; de janeiro a novembro, o anterior.
- **Avanca sozinha a cada 7 s**: a barra da parte atual enche por CSS e o `animationend` passa para a
  seguinte, entao pausar e so `animation-play-state` (botao, espaco, segurar a tela, aba oculta). Toque ou
  clique no palco anda (o terco da esquerda volta), setas tambem; Esc sai. **Movimento reduzido vira uma
  pagina que rola** (`PaginaUnicaDoAno`).
- **A linha do ano e SVG a mao** (`LinhaDoAno`), medida por `ResizeObserver`.
- **O que cada cena ganhou alem do texto** (rodadas de ideias em video, escolhidas pelo usuario): abertura com
  os contadores do ano (`ContadoresDoAno`), uma bolinha por mes na linha e "Saldo das contas hoje" no fim dela
  (a "1.5"); o ano em tres numeros com o titulo sem valor ("Em 2026, entrou mais do que saiu"), o valor so em
  "Ficou", em destaque, e "E como se voce tivesse guardado R$ X por mes" com 12 moedas (a "2.3"); o melhor mes
  com o podio (a "3.1"); para onde foi com "R$ X por mes" em cada categoria, a media mensal e os blocos do
  tamanho de cada gasto (a "4.4"); o dia mais caro com "13 dias comuns" e como o dia se dividiu (a "5.4"); o
  que concluiu com os carimbos "Quitado"/"Comprado" e o total do que agora e seu (a "6.4"); patrimonio com os
  marcos redondos na linha (`marcosDoPatrimonio`) e o "4,1x" acima dos numeros (a "7.4", subido a pedido para
  nao encostar no marco de 100 mil); o fechamento com um desenho animado sem parar em cada bloco
  (`DesenhoDoResumo`: brilho percorrendo a linha, barras ondulando, rosca girando) e o selo "N meses no azul"
  abaixo dos botoes (a "8.1" com parte da "8.3", sem confete). As regras sao puras e testadas
  (`constants/retrospectiva`, `geometriaDosDesenhos.ts`); a contagem de numero que nao e dinheiro e o
  `NumeroEmContagem`, a mesma faixa do `ValorMonetario`.
- **Rotulo do grafico e so o valor**: sem o nome do mes ou do dia, sem a faixa azul vertical e sem fundo,
  verde quando sobrou e vermelho quando saiu (`tomDoRotulo`); a bolinha pulsa. **A legenda da linha comeca na
  vertical tracejada de Janeiro** (`--x-legenda`, da geometria), e o subtitulo das cenas sem coluna lateral cabe numa
  linha. "O ano em tres numeros" nao tem legenda ("Saldo das contas em 2026" foi tirado a pedido). O "Saldo das contas
  hoje" da abertura sobe e conta ate o valor quando a linha termina de se desenhar.
- **As setas ficam no meio da tela, na vertical** (pedido do usuario em 18 de Dezembro de 2026; antes ficavam no meio
  do espaco acima da linha, e antes disso sobre o grafico, "muito coladas"). Sao filhas da moldura, fora do `main`,
  com `top: calc(50% - 24px)`, e entram deslizando da borda com `--ease-spring`.
- **Nada se encosta com mais ou com menos registros** (o usuario achou em producao o que o dev nao mostrava). Antes de
  dar a Retrospectiva por pronta, confira as oito cenas com os dados de producao, com muitos registros (valores de
  milhao, nomes longos, 30 despesas no dia) e com poucos (tres meses, ano no vermelho), em 1920, 1600, 1366x650 e 390:
  - o dia mais caro mostra as quatro maiores despesas e junta o resto em "Outras N despesas"
    (`despesasEmDestaqueNoDia`); o percentual so aparece no pedaco com 10% ou mais; a legenda e uma linha so por
    despesa, com nome e categoria em reticencias e o valor inteiro; mais de 21 dias comuns desenham 20 e um "+N";
  - marcos do patrimonio: valores passados no mesmo mes ou em meses vizinhos ficam so com o mais alto
    (`marcosDoPatrimonio`); o rotulo nunca sai da area do grafico (na cena a curva ganha folga em cima e a haste
    encurta), desvia da legenda, alinha pela ponta perto das bordas, e marcos que ainda se cruzariam ficam so com o
    mais alto. Abaixo de 600px a legenda some. O rotulo do ponto (melhor mes, dia mais caro) tambem alinha pela ponta;
  - os desenhos do fechamento tem no maximo 48px por 20px e ficam na linha do rotulo, nunca na do valor;
  - **as medias contam so os meses com lancamento** (`mesesComMovimento`, pedido do usuario em 18 de Dezembro de
    2026): "E como se voce tivesse guardado" (uma moeda por mes com lancamento), o "por mes" de cada categoria, "Em
    media, sairam" (que ganha "por mes com lancamentos" quando algum mes ficou vazio) e o dia comum do dia mais caro
    (`diasDosMesesComMovimento`, o mes atual ate o ultimo dia contado). Os "dias contados" da abertura continuam o ano;
  - "Meses no azul" e o podio ignoram mes fechado sem lancamento ("Em 3 dos 4 meses fechados com lancamentos");
    sem nenhum mes no azul a frase diz que saiu mais do que entrou; melhor mes negativo e "o mes em que menos faltou";
  - as barras de "Para onde foi" tem todas 14px e dividem as colunas por `subgrid`, para as trilhas terminarem juntas;
  - o rotulo de cada numero fica numa linha (ate 320px; ao lado de um complemento, `clamp(180px, 14vw, 280px)`) e os
    tres numeros nao quebram de linha quando o complemento aparece;
  - "E como se voce tivesse guardado" e o "4,1x" usam o mesmo recuo da borda direita (`blocoRecuado`, de 40px a 200px).
- **Ajustes de posicao pedidos depois de ver a tela**: as 12 moedas tem 26px e ficam na linha da nota do "Ficou", para
  o bloco ocupar a mesma faixa que Entrou, Saiu e Ficou; o podio sobe como o "4,1x" (`lugarDoComplemento: 'alto'`); os
  blocos de "Para onde foi" terminam na linha de "Outras N categorias" (`alinharAoLado`: o texto estica ate a lista e os
  blocos ocupam a sobra, com 64px no minimo); o "4,1x" fica ate 200px antes da borda direita (`blocoRecuado`); no
  fechamento o desenho do patrimonio e uma reta curta, para nao encostar no valor, e o anel dos meses no azul tem 104px.
  O fechamento nao tem legenda: a linha fica apagada atras dos cartoes, a frase apagava junto e o cartao "Patrimônio"
  ja diz o mesmo.
- **Complemento so onde cabe**: os blocos ao lado dos numeros e os de baixo de "Para onde foi" e "O que voce
  concluiu" somem entre 900px e 1599px de largura ou abaixo de 800px de altura (em 1440px os numeros
  quebravam e o "4,1x" encavalava no titulo); abaixo de 900px a cena rola e eles voltam, empilhados. O carimbo
  e uma coluna do cartao, entre o texto e o valor: posto por cima, cobria a nota em telas mais estreitas.
  Recusadas nesta rodada: o 2026 gigante e a previa lacrada da abertura, a barra "De cada R$ 100", o mes a mes,
  o ranking e as vezes da media do melhor mes, os quadradinhos de 100, o recibo do dia, o alfinete na linha
  das conquistas, a composicao do patrimonio e o "E 2027?".
- **O convite e a "ideia 5"** (`ConviteRetrospectiva`): uma faixa entre o titulo do Dashboard e o painel de
  saldo, de 15 de dezembro a 7 de janeiro, so quando a retrospectiva existe. Em janeiro ela e a do ano
  anterior inteiro, de janeiro a dezembro (o PrismaAPI fecha o ano em 31 de dezembro); ficar ate 31 de janeiro
  foi recusado, a primeira semana basta para rever. O X a dispensa para aquele
  ano (`prisma:retrospective-dismissed`) e leva o foco ao conteudo. Recusados: a pilula no cabecalho e a
  faixa com a previa do ano. **Em Relatorios a mesma faixa fica o ano todo, sem o X** (a "ideia 13").
  - **O convite entra e sai com a tela** (pedido do usuario: ele aparecia sozinho antes do Dashboard e
    ficava aceso na saida). No Dashboard ele e `data-onda="peca"` e, enquanto a primeira resposta nao
    chega, deixa um `aria-busy` escondido que segura a onda; em Relatorios sobe com os blocos e sai na
    cascata de `saidaDosRelatorios` (`data-saida="convite"`). A resposta fica guardada no modulo durante a
    sessao, entao a faixa ja esta no lugar nas visitas seguintes e nao abre de novo; so na primeira visita
    a Relatorios, sem resposta guardada, ela abre (`grid-template-rows`).
- **Entrar pelo convite: o "2026" vira o titulo** (a "ideia 10" entre dez em video). No clique,
  `partirDoConvite` (`chegadaPeloConvite.ts`) guarda onde esta o ano do convite e cobre a tela com uma copia
  dela (`copiarNoLugar`, de `utils/copiaNoLugar.ts`, a mesma da `useSaidaAnimada`); quando a `HistoriaDoAno`
  monta, `chegarPeloConvite` apaga a copia, faz o ano voar e crescer ate o "2026" do `h1` e segura as outras
  animacoes da cena (`segurarAnimacoes`) ate o pouso. Mede o titulo com a animacao dele desligada (o
  `translateY` de entrada deixava o pouso 14px abaixo). Uma camada de fonte so: duas cruzando duplicavam o ano.
  Sem a tela em 1,5 s a copia some sozinha; Esc no meio do voo desfaz tudo; sob movimento reduzido nada
  acontece. Recusadas: o convite crescendo ate a tela, a linha do saldo voando ate a linha do ano, a folha
  subindo, o circulo do botao, a onda com as partes acendendo, o mergulho pelo botao, o traco que abre a tela,
  os meses passando e as doze colunas.
- Nao entra no card "Telas" de Configuracoes e nao salva imagem.

## Metas e desejos
Tela `/planejamento/metas`, "Metas" na sidebar e "Metas e desejos" no titulo — e planejamento, nao vitrine.

- **O historico e a tela; o preco atual e so a ultima linha.** Registrar preco nunca sobrescreve
  (`POST /metas/{id}/precos`); `AtualizarMetaRequestDTO` nunca mexe em preco.
- **A analise e do servidor; a frase e da interface**: `AnaliseMetaResponseDTO.leitura` e um `LeituraMeta`
  (`PRIMEIRO`, `MENOR`, `ABAIXO_DA_MEDIA`, `ACIMA_DA_MEDIA`, `MAIOR`, `ESTAVEL`), com os textos em
  `constants/meta`. O servidor olha primeiro a posicao na faixa (5% de folga nos extremos) e so depois a
  media. Um registro so e "Primeiro registro", nunca "Preço estável"; no lugar da curva entra o quadro
  "Histórico de preços" (a "ideia 2" entre quatro, o desenho das proximas cobrancas das assinaturas).
  Recusados: a frase solta com tracejado, o grafico esperando o segundo preco e o quadro da pausada.
- **Todo cartao de meta tem o fundo `--surface`**, inclusive comprada e cancelada (o `--surface-muted` foi
  tirado a pedido: a fileira ficava com duas cores). **Os totais olham so o que esta em acompanhamento.**
- **`VariacaoPreco` e outro componente, nao o `IndicadorVariacao`** (nao unifique): preco que cai e verde, e
  ele sempre escreve "Baixou"/"Subiu". O "R$" tem o tamanho dos algarismos — unica excecao ao simbolo
  reduzido. O percentual vai num `Selo` no tom da variacao. A "Variação total" da analise leva a cor da
  noticia, sem seta, e o percentual desce para uma linha que diz o que ele e ("17,0% mais barato que o
  preço inicial"): o usuario nao entendia o "20,4%" solto.
- **A variacao diz em relacao a que e**: no cartao e no cabecalho do detalhe e desde o primeiro preco
  ("Desde o primeiro registro"); no historico, em relacao a linha anterior.
- **Acoes do cartao, nessa ordem: registrar preco (+), abrir o site e excluir**, com dica pelo `DicaAcao`
  (o `title` do navegador nao substitui): **embaixo** do botao (pedido do usuario), num portal com posicao
  fixa (dentro do cartao o seguinte a cobria), depois de 400 ms de mouse parado ou na hora pelo teclado;
  `aria-hidden`, porque o `aria-label` ja diz mais. No toque nao aparece.
- **Cartao da meta**: preco abaixo do titulo e variacao abaixo do preco (lado a lado nao cabia em 324px).
  Embaixo, o grafico da "ideia 9" (`CurvaDoCartao` em SVG, a linha simples de antes era "muito simples"):
  area, um ponto por registro, a media tracejada e a regua de tres colunas ("Primeiro", "Média", "Mais
  recente", que pisca), a "ideia 5" de outra rodada. Recusados: numeros soltos no grafico, pilulas, legenda
  sem o mais recente e lista de tres linhas. Um selo diz o que o preco significa (`leituraNoCartao`).
- **No detalhe, a situacao fica ao lado do nome, no titulo do modal** (`seloTitulo`). Os seis numeros da
  analise ficam em duas colunas no celular e em tres a partir de 600px (sempre pares completos).
- **Detalhe horizontal** em tres colunas: resumo, analise 3 x 2 e, abaixo, frase, grafico e registro; a
  direita, historico, "Abrir a página do produto", situacao e a observacao num bloco com borda e rotulo
  "Sua observação" (sem rotulo foi lida como texto do sistema; borda e nao fundo, que e a voz do produto).
- **Registrar preco funciona como o registro de investimento**: a linha nova recebe o voo a partir do campo
  de preco, a variacao entra depois do pouso, e o `GraficoHistoricoPreco` chega em duas fases detectadas no
  render (a curva abre espaco no nivel do anterior e so depois vai ate o preco novo, com pulso e rotulo).
  Os dados do grafico sao memorizados: um array novo a cada render cancelava a animacao.
- **O detalhe da meta cabe na altura do de investimento** (750px a 1920x903), para a notificacao do
  registro nao cobrir "Editar" e "Fechar". Deslocar a notificacao foi recusado ("ficou no meio da tela").
  Conteudo novo no detalhe precisa manter essa altura.
- **A media do grafico de preco e discreta, mas legivel**: tracejado fino em `--text-subtle`, rotulo "Média
  R$ 32,18" contornado na cor da superficie (ja foi invisivel e ja chamou atencao demais), desenhado pela
  `shape` da `ReferenceLine` para deslizar ate a media nova. O eixo X usa o indice como chave.
- **Chegar pelo aviso e uma transicao em tres tempos** (`?meta=<id>`): a lista entra, o cartao rola para a
  vista e acende (`chamado`), e o detalhe cresce do retangulo do cartao (`origem` do `Modal`). Clicar no
  cartao abre como antes, sem origem.
- **Nao ha scraping nem atualizacao automatica de preco**; o link do produto abre numa aba nova.

## Relatorios
Tela `/relatorios`, recorte em `SeletorPeriodoRelatorio`.

- **Relatorio se pede por dia** (duas datas ISO), e todo atalho termina hoje. Os seis recortes ficam a
  vista como botoes (abaixo de 900px, `CampoSelecao`); as datas proprias so aparecem com "Personalizado".
- **O agrupamento segue a duracao**: por dia ate dez dias, por semana ate quarenta e cinco, por mes acima.
- **Cada origem de "Gastos por conta e cartão" tem uma cor**, por `coresDasOrigens` (hash em
  `TOKENS_COR_ORIGEM`, oito matizes sem vermelho nem cinzas, colisao vai para o proximo livre).
- **Ordem dos blocos por pergunta**: resumo; "Receitas e despesas"; o Mapa do dinheiro; a composicao
  ("Gastos por categoria" a esquerda; "Receitas por categoria" e "Gastos por conta e cartão" numa coluna a
  direita); por ultimo "Evolução do saldo" e "Evolução do patrimônio" lado a lado.
- **Na composicao, a direita tem o tamanho do conteudo e a esquerda acompanha** (a "ideia 2" entre quatro;
  o usuario achou as origens "muito espaçadas", repartindo a altura que sobrava). Os dois cards da direita
  ficam com as linhas no espacamento normal; "Gastos por categoria" (`preencherAltura`) termina na mesma
  linha que eles, com piso de quatro linhas (`linhasMinimas`), rola por dentro e ganha "Ver mais
  categorias — N no total"/"Voltar ao início da lista", que desce e volta na lista. Recusados: os dois cards
  num so, a barra "Onde o dinheiro saiu" no fim e um card so com a esquerda acompanhando; antes deles, as
  receitas numa faixa baixa e as origens repartindo a sobra. Abaixo de 1100px, empilhados, cada card volta
  a sua altura e gastos volta ao "Ver mais".
- **A variacao fica dentro da `BarraResumo`**, no item a que pertence.
- **Mapa do dinheiro** (PRM-76): de cada real que entrou, para onde foi. Tres colunas (a "ideia 1" entre
  quatro): receitas a esquerda, o total no meio e os destinos a direita. Recusados: coluna a mais com
  "Gastou / Investido / Sobrou", o mapa estreito com painel "De cada R$ 100" e o leque de cima para baixo.
  - **A direita, os gastos vao da menor parte para a maior** (a "ideia 4" entre tres), "Investido" e
    "Sobrou" no fim depois de um vao. A lista do celular segue a mesma ordem.
  - **Cada destino e "35% Moradia — R$ 2.200,00"**: a parte em negrito na cor do bloco, o nome, o travessao
    e o valor em cinza (a "ideia 16" entre dezenove; recusados selos, nome em cima do valor, tabela,
    etiquetas com fundo, barra embaixo do nome e linhas-guia). Cada destino tem uma linha so dele, da
    altura do bloco (`linhaMinimaSaidas`), e a altura do mapa sai da soma das linhas.
  - As pontas saem de `montarMapaDoDinheiro` (testada) e **somam o mesmo valor dos dois lados**: o que tem
    menos de 5% vai para "Outras categorias" (lista ao passar o mouse; se so uma ficar abaixo, aparece
    sozinha), o que nao tem categoria em "Sem categoria", mais "Investido" (`investidoNoPeriodo`) e "Sobrou".
    Saiu mais do que entrou, a diferenca vai a esquerda como "Saiu do saldo"; resgatou mais do que aportou,
    "Resgatado". Receitas e despesas sao as da barra do topo, para os numeros baterem.
  - **Faixas neutras e translucidas, cor so nos blocos** (o Sankey colorido da boas-vindas era "muito
    forte"): o mouse ou o foco acende o caminho na cor da categoria. SVG a mao, rotulos em HTML.
  - **Clicar numa categoria abre Lancamentos filtrado por ela e pelo periodo** (`periodoDaUrl`, testada, so
    aceita duas datas reais ate 2100 com o inicio antes do fim). Destino em tela oculta deixa o rotulo sem
    link. Abaixo de 900px o desenho vira uma lista de barras com os mesmos numeros.
  - **Entrada fio a fio** (a "ideia 4" entre tres em video), quando o mapa entra na tela (25% a vista), so
    na primeira vez. Recusadas: todas as faixas juntas com brilho e as faixas abrindo do meio.
- **A tela entra e sai em cascata**: os blocos sobem com 70 ms entre eles; na saida
  (`saidaDosRelatorios`) os rotulos do mapa somem, faixas e blocos se recolhem e os cards (o convite
  primeiro) descem e somem antes de a proxima tela entrar.
- **Reusa `GraficoFluxoCaixa` e `DistribuicaoCategorias` do dashboard**, com titulo e descricao por prop.

## Telas ocultas

O card "Telas" de Configuracoes (`PainelTelas`) liga e desliga cada tela do menu (as quatro de
Lancamentos, as quatro de Contas e cartoes, as seis de Planejamento, Investimentos e Relatorios;
Dashboard e Configuracoes nao). A escolha mora no PrismaAPI (`GET`/`PUT /telas/ocultas`,
`TelasOcultasRequestDTO` e `TelasOcultasResponseDTO`, enum `Tela`). Interruptor ligado e tela no menu.

- **`ProvedorTelas`/`useTelas`** carrega uma vez, grava cada mudanca em fila e desfaz com toast se o
  `PUT` falhar.
- **A ultima lista fica no `localStorage`** (`CHAVE_TELAS_OCULTAS`, `prisma:hidden-screens`) e vale ja no
  primeiro render: ao recarregar uma tela ocultavel, ela nao espera o `GET /telas/ocultas` para pedir os
  proprios dados. O `GET` continua saindo, em paralelo, e corrige a lista (a escolha mora no servidor, e
  outro navegador pode ter mudado). Cada gravacao atualiza a copia na hora, e o desfazer a devolve. Lista
  guardada com valor fora do enum `Tela` e ignorada. `estaOculto(destino)` aceita qualquer destino (com ou sem query) e o traduz por
  `telaDoDestino` (`constants/tela/tela.ts`) — todo atalho novo passa por ele.
- O grupo do menu some com todas as telas ocultas (`navegacaoVisivel`), a secao some sem itens, e o
  grupo cujo destino padrao sumiu abre na primeira tela restante. Os grupos do card saem da propria
  `navegacao`; "Outras telas" junta itens de secoes diferentes do menu e por isso se ordena pelo
  tamanho do rotulo (Relatorios antes de Investimentos), sem mudar o menu.
- **Endereco de tela oculta explica, nao redireciona**: o `LayoutAplicacao` troca o `Outlet` por
  `TelaOculta` ("Esta tela está oculta", "Mostrar de novo", "Ir para o Dashboard"). So na primeira
  visita, sem lista guardada, a tela ocultavel espera a lista sem renderizar nada; se o `GET` falhar,
  vale a lista guardada (ou tudo aparece, sem ela) e o card mostra o erro.
- **O que leva a uma tela oculta some junto**: avisos com `rota` nela (filtro do frontend), "Ver todos"
  de Últimos lançamentos, "Ver faturas" do cartao, atalhos da 404, os links dos lancamentos gerados, e,
  com "Todas" de Lancamentos oculta, a busca global e "Novo lançamento". Os numeros do dashboard
  continuam.

## Notificações
Toda confirmacao ou falha passa por `useNotificacoes()` (`ProvedorNotificacoes`), que desenha
`ItemNotificacao` e `AreaNotificacoes` (`components/ui/Notificacao`). Nao existe outro caminho de toast.

- **API: `sucesso`, `erro`, `aviso`, `informacao`.** `erro(titulo, causa)` recebe o erro capturado e extrai
  a mensagem; sem mensagem, "Tente de novo em alguns instantes.". A tela nao escreve `erro instanceof
  Error ? ...`.
- **Gravar e excluir passam pelo `useGravacao`** (`hooks/useGravacao.ts`): `gravar(pedido, confirmacao,
  falha)` liga o carregando, mostra o sucesso ou o erro e devolve se gravou; quem chama decide o que vem
  depois (fechar, recarregar, `atualizarAvisos`). Os hooks `useGravacao*` das telas montam so os textos.
  Era o mesmo `try`/`catch`/`finally` copiado dezessete vezes em nove telas; nao volte a copia-lo.
- **Texto**: sucesso termina com `!` e nomeia coisa e acao ("Compra parcelada cadastrada com sucesso!"),
  com o item na descricao; o titulo do erro tambem termina com `!` ("Não foi possível excluir a conta!",
  pedido do usuario em 1 de Dezembro de 2026) e a descricao e a mensagem do servidor.
- **Tempo** (`constants/notificacoes.ts`): 5 s sucesso e informacao, 7 s aviso, 8 s erro, mais um
  acrescimo por caractere acima de 70, ate 12 s. A barra na base e o tempo restante; a pilha pausa com
  mouse, foco dentro ou aba em segundo plano. No maximo tres; mensagem identica reinicia o tempo e mostra
  "2×", "3×".
- **A cor do tipo fica so na barra de baixo e no icone** (o mesmo selo de 32px das linhas do sino). Nao
  reintroduza borda, faixa lateral nem contorno colorido.
- **Largura do texto, de 400px a 560px** (720px foi achado grande demais); abaixo de 600px, largura toda.
  No toque, segurar pausa e deslizar para a direita dispensa.
- **Entrada em camadas**: a linha abre espaco enquanto o cartao desliza com `--ease-spring`, e cada tipo
  tem o seu gesto no icone (check e X se desenham, o erro treme, o aviso balanca, o "i" sobe).
- **A saida e em linha reta e anda desde o primeiro quadro** (pedido do usuario): `useMedidaSaida` mede o
  item antes de sair e o `.clip` fica absoluto, enquanto a linha colapsa pela altura medida. Recusados: o
  recuo de 8px antes da arrancada ("ta parando no meio"), o cartao preso ao fluxo (afundava na diagonal
  sobre o vizinho) e `--ease-in` puro (ficava parado depois do clique). A remocao vem depois do colapso.
- **Acessibilidade**: lista `aria-live="polite"`, erro `role="alert"`, os demais `role="status"`. Fechar
  leva o foco a notificacao seguinte ou ao `<main>`.
- **A pilha vai por portal para o `body`**: o `#root` tem `isolation: isolate`, e dentro dele o
  `--z-toast` ficava atras do modal.

## Avisos
O sino abre o `PainelAvisos` (`avisoService`). O servidor deriva os avisos dos mesmos dados das telas:
faturas nao pagas que vencem dentro da antecedencia (15 dias por padrao) ou venceram ha ate 15 dias,
despesas pendentes, agendamentos, receitas a receber e recorrentes sem lancamento, cartoes a partir do
percentual escolhido, orcamentos a partir de 80%, o primeiro dia da Agenda sem dinheiro, o primeiro mes de
previsao negativa, investimentos e metas sem atualizacao alem do lembrete e as assinaturas que ficaram mais
caras nos ultimos 30 dias.

- **Cada tipo tem o seu texto**: receita e "a receber"; transferencia agendada diz o destino. Aviso de
  limite e de investimento nao tem `valor` (um numero solto parecia algo a pagar).
- **A urgencia esta na cor do icone**, nao no fundo da linha.
- **Os novos vem agrupados por severidade** (`gruposSeveridadeAviso`): "Urgentes", "Pedem atenção" e "Para
  acompanhar", com titulo fixo no topo da rolagem e, com dois grupos ou mais, atalhos que rolam ate o grupo
  e levam o foco ao primeiro aviso dele. "Lido" e "Adiar" aparecem sobre a coluna de valor no hover e no
  foco (a linha continua link) e, no toque, numa fileira propria.
- **O painel brota do sino e se recolhe nele**: `clip-path` a partir do canto do sino com `scale` em
  `--ease-spring`, a moldura antes do conteudo e as linhas em cascata ate a oitava; na saida o conteudo some
  primeiro e a moldura recua ate o sino (com `--ease-in` ficava vazia e parada). Fica montado ate o
  `animationend` da propria saida (`usePresencaDoPainel`), `inert` enquanto sai: desmontar por timer de
  mesma duracao cortava a saida pela metade.
- **Ler e adiar marcam a situacao, nao o aviso.** `estado` e `NOVO`, `LIDO` ou `ADIADO`; o servidor grava
  uma assinatura (severidade, data e valor) e o aviso volta a `NOVO` quando ela muda (a fatura lida volta
  se o valor mudar ou a sete e a dois dias do vencimento; o adiado volta em `adiadoAte`).
- **O aviso lido desce para "Lidos e adiados"**, grupo recolhido. "Adiar" abre "Amanhã", "Em 3 dias", "Em 1
  semana"; Escape fecha so elas. Adiar confirma por toast; ler nao. O foco vai ao aviso novo seguinte ou ao
  titulo do painel.
- **Destinos**: fatura a `/faturas?fatura=<id>`; meta a `/planejamento/metas?meta=<id>`; investimento a
  `/investimentos?investimento=<id>`; conta vencendo, agendamento e receita a `/lancamentos?editar=<id>`;
  o dia sem dinheiro a `/planejamento/agenda?dia=<data>`; assinatura a
  `/planejamento/recorrentes?recorrente=<id>`; limite, orcamento, previsao e recorrente levam a tela.
- **`INVESTIMENTO_DESATUALIZADO`** aparece com `dataAtualizacao` de 30 dias ou mais e some ao registrar
  aporte ou saldo, sem tarefa agendada.
- **A lista mora no `ProvedorAvisos`** (`useAvisos().avisos`): o sino e as preferencias leem a mesma lista,
  e `/avisos` e pedido uma vez. **Quem muda o que um aviso le chama `useAvisos().atualizarAvisos()`**
  (Investimentos, Metas, Orcamento, Configuracoes e o cadastro de "Posso comprar?"); ao mexer nas outras
  telas, use o mesmo hook. **O sino nao recarrega a lista**: as acoes poem a resposta do `POST` na lista
  (`substituirAviso`, `substituirAvisos`).
- **Os avisos nao ficam guardados no navegador**: o PrismaAPI ja os guarda no Redis (15 min, limpo a cada
  gravacao), e uma copia local mostraria um contador de outra hora.
- **Preferencias em Configuracoes** (`PainelPreferenciasAvisos`, `GET`/`PUT /avisos/preferencias`): um
  interruptor por tipo em tres grupos. "Pagamentos e agenda" vai do rotulo mais curto ao mais longo pela
  largura desenhada (pedido do usuario); "Planejamento" fica fora da regra (ordenar foi feito e desfeito a
  pedido). A antecedencia fica no cabecalho do grupo, o percentual ao lado de "Limite do cartão" e os
  lembretes ao lado do tipo; esses seletores abrem sempre para baixo (`abrirSempreAbaixo`) e tem a largura
  exata do gatilho (`listaNaLarguraDoCampo`), pedidos do usuario. Opcoes fixas (3/7/15/30 dias; 70/80/90%;
  metas 7/15/30 e investimentos 15/30/60 — 90 dias foi achado longo demais); outro valor e `400`. Grava em
  fila e desfaz com toast se falhar. "Mostrar de novo" (`DELETE /avisos/leitura`) devolve tudo aos novos.
- **"Limite de gastos" fica logo abaixo de "Aparência"** (`PainelLimiteGastos`, PRM-73; a "ideia 4"): duas
  regras lado a lado, "Parte do que eu ganho" (10% a 100%) e "Menos que o meu costume" (0% a 50%), cada uma
  com interruptor e barra de arrastar, e embaixo qual vale e o limite do mes; com as duas ligadas vale a
  menor. A previa acompanha o arraste (`calculoLimite.ts`); a gravacao sai ao soltar. As barras andam de 1
  em 1% (de 5 em 5 foi trocado). **A barra e os numeros crescem juntos ao abrir** ("vai crescendo essa
  barra ate chegar na porcentagem"), depois do esqueleto minimo. **`BarraDeslizante`** e o slider do
  projeto, no lugar do `<input type="range">`.
- **Configuracoes entra em cascata e sai como "Posso comprar?"** (`useSaidaAnimada('dar-lugar')`). Layout:
  "Aparência" e "Versões" na primeira linha; os grupos de avisos por container query sobre `.layout`.

**O sino**

- **Conta so os avisos `NOVO`** ("3 novos"); acima de 99 vira "99+", com o numero exato no `aria-label`.
- **O contador** tem 14px de altura, corpo de 11px, peso 700 (`--fs-2xs`, unico uso; 16/12 chamava
  atencao demais e 13/10 ficou ilegivel), fundo `--counter` com numero branco nos dois temas (o
  `--negative` do escuro e claro demais para branco). O numero e centrado pela tinta (`data-nudge` no "1" e
  no "99+") e a largura sai de `--badge-chars`. Mexeu em fonte, corpo, peso ou cor, meca de novo.
- **O sino balanca enquanto ha aviso novo** a cada 6 s, preso pelo topo, com o badalo no mesmo ritmo
  (`balancarSino` e `badaloSino` sao uma linha do tempo so); a quantidade subir reinicia o balanco.
- **Abaixo de 680px o painel se ancora no header**, nao no sino, senao saia da tela. Mexeu nos botoes do
  header, meca de novo.

## Tela de boas-vindas
`components/boasVindas/` desenha a abertura que aparece a cada nova aba ou janela, antes de qualquer rota
(inclusive link direto, que continua valendo depois do "Começar"). Recarregar a aba nao a mostra: a marca
fica em `sessionStorage` (`prisma:welcome-seen`). O portao fica no `Aplicacao.tsx`, dentro do
`ProvedoresAplicacao`, para herdar o tema.

- **O fundo e uma linha de saldo** (`LinhaDoSaldo`): grade fina e uma serie em `--chart-1` que corre baixa
  sob o conteudo e sobe ate o ponto "hoje", seguindo tracejada como previsao. Uma cor, sem particula —
  raios coloridos e um Sankey foram recusados por exagero. **Depois do "hoje" nada pode parecer corte**:
  tracejado parado nascendo no ponto, sem cone de previsao, nada acima dele.
- **A entrada conta a serie em ordem** (linha e area, ponto, selo, tracejado) e, em laco, um brilho
  percorre a linha e o halo pulsa na chegada: os atrasos do halo e do brilho sao uma conta so — mexeu num,
  mexa no outro.
- **O grafico se ancora na largura** (SVG 1440/900, base no rodape); a parte plana ocupa ate 126 unidades e
  o `--folga-grafico` depende disso: mexeu em `SALDO_Y`, refaca a conta. 1920x935 fecha sem rolagem.
  Abaixo de 600px o grafico vira o fechamento da tela. Selo e ponto tem tamanho de interface
  (`--escala-inversa` medido por `getScreenCTM`).
- **Cards e "Começar" saltam no hover** pela propriedade `translate` — so desta tela.
- **A frase e `FRASE_BOAS_VINDAS`** ("Veja para onde vai cada real.").
- **A entrada da marca** soma tudo a `--inicio-marca`: o logo encaixa as faces, pulsa e solta a onda, e so
  depois as letras de "Prisma" saem de tras dele, o "a" primeiro.
- **A saida e em cascata, e so o logo viaja ate o menu** (View Transition com `marca-em-transicao`). As
  letras recolhem para dentro do logo, o "P" primeiro, e **toda saida termina antes de
  `DURACAO_DESPEDIDA_MS`**, quando a View Transition fotografa a pagina. No menu o nome sai de dentro do logo
  como palavra inteira, depois do pouso (letra por letra e nome voando junto foram recusados), com o
  `clip-path` na borda direita do logo; as classes de chegada saem em `DURACAO_CHEGADA_MS` — mexeu no
  `MenuLateral.module.css`, refaca. Abaixo de 1100px a troca e so o esmaecimento.
- **Sem View Transitions, com aba oculta ou movimento reduzido, entra direto.** No celular a tela sobe ao
  topo antes da despedida.

## Pagina 404

A rota `*` fica fora do `LayoutAplicacao` (sem sidebar nem header), como a Retrospectiva, dentro do
`ProvedoresAplicacao` para herdar o tema. A marca no topo leva ao dashboard e quatro atalhos em pilula
levam as telas de entrada.

- **O heroi e uma serie que sobe e para**: traco cheio ate o ultimo ponto, marca vertical no corte e
  tracejado ate um ponto oco — o tracejado do produto ja significa "nao aconteceu". SVG a mao.
- **Laco de ida e volta** (`sweep-series`): avanca ate 42%, segura ate 62%, recua. Variaveis
  `--draw-length`, `--sweep-duration` e `--draw-duration`. `VARREDURA_IDA` no TSX e o quadro de 42% no
  CSS sao o mesmo numero.
- **O comprimento sai da geometria** (soma das hipotenusas), nao de `getTotalLength()`, e os tracos
  animados **nao** usam `non-scaling-stroke` (com ele a animacao corta a linha no celular).
- **Movimento reduzido tem regra propria**: o traco perde animacao e tracejado e o halo sai — a regra
  global pararia no quadro da linha recolhida.
- **"Voltar" so aparece com historico** (`location.key !== 'default'`).
- E o unico cartao com sombra, porque flutua sozinho. A tela troca o `document.title` e o devolve ao
  sair.
- **Moldura e cena sao compartilhadas** (`components/erro`): `MolduraDeErro` desenha tela, marca,
  cartao, palco e conteudo, e `SerieInterrompida` e a cena. A 404 passa o `CodigoDeErro` ("404") e o
  rodape de atalhos; o resto da pagina mora em `pages/erro`. A cor da serie e `--cor-serie`: `--accent`
  por padrao e `--chart-3` (o par grafico do vermelho) com `data-tom="erro"`.

## Falha geral

Erro de renderizacao ou pacote de tela que nao chegou. Mesma moldura e mesma cena da 404, contando o
proprio erro em tom vermelho. A regra e `utils/falhaDeTela.ts` (testada): `ChunkLoadError` e as mensagens
de import dinamico do Chrome, do Firefox e do Safari sao **"Falha de carregamento" — "O Prisma nao
carregou"**; o resto e **"Erro inesperado" — "O Prisma parou de funcionar"**.

- **Dois limites** (`LimiteDeErro`, componente de classe):
  - um em volta do app inteiro, no `Aplicacao`, **fora do roteador e dos provedores**. Mostra a
    `TelaDeFalha`, que por isso nao usa hook de roteador, tema nem telas: a marca e um `<a href="/">`, o
    tema vem do script do `index.html` e o `main` leva `role="alert"`;
  - outro em volta de cada tela, no `LayoutAplicacao`, com `key` pelo caminho. Mostra a `FalhaNaTela`
    ("Esta tela parou de funcionar") dentro do shell, com menu e header funcionando, e a proxima tela
    comeca limpa.
- **Nunca mostra o texto do erro**, e a unica acao e "Recarregar a página": um "Tentar novamente" nao
  funciona depois que um `lazy()` falhou. A falha geral diz "Nada foi alterado nos seus dados."
- **Pacote que nao chegou passa primeiro pela recarga automatica** de `carregarTela`; so se falhar de
  novo a `FalhaNaTela` aparece.
- A `TelaDeFalha` e o CSS da moldura vao no pacote inicial (2,8 kB comprimidos): a tela que avisa que um
  pacote nao chegou nao pode depender de outro pacote.

## Docker e publicacao

`Dockerfile`, `docker-compose-prismaweb.yml` e `docker/` empacotam o build num `nginx-unprivileged` na
porta `8080`. Esteiras: `ci.yml` (build e imagem em todo PR para a `main`) e `release.yml` (publicacao
no Docker Hub ao mergear). Nomes e arranjo seguem os do PrismaAPI.

- **O compose e de execucao**: sobe `gurudohimalaia/prismaweb:latest`, sem bloco `build` (um build local
  carimbaria uma versao inventada). Em producao publica `5173` no host sobre `8080` e aponta para a API
  em `9027`; o dev nao usa compose (`npm run dev` em `5173`, API em `9017`). A URL da API vem de
  `PRISMA_API_URL` no `.env` ao lado (ignorado pelo git); o `.env.example` documenta `VITE_API_URL` (dev)
  e `PRISMA_API_URL` (container).
- **A URL da API e de execucao, nao de build**: `docker/40-prisma-config.sh` roda no entrypoint e grava
  `config.js` a partir de `PRISMA_API_URL`; o `index.html` o carrega antes do bundle. O nginx serve
  `config.js` com `no-store` e `index.html` com `no-cache`. Configuracao de execucao nova entra no
  script, no tipo `ConfiguracaoExecucaoPrisma` (`vite-env.d.ts`) e em `ambiente.ts`. O script usa `sed`
  com escape de aspas e barra; edite-o pelo editor (por heredoc no Git Bash as barras sumiram).
- **As tags git sao a fonte da versao**, nao o `package.json` (so a primeira versao, sem tag). Incremento
  pelo rotulo do PR (`release:major`, `release:minor`, padrao patch).
- **Duas tags de imagem por release**: `X.Y.Z` e `latest` (as de `{{major}}`, `{{major}}.{{minor}}` e
  `sha` foram removidas).
- **A release so e criada depois da imagem publicada.** As notas sao a descricao do PR (pela variavel
  `DESCRICAO_PR`, nunca interpolada no script), o `docker pull` da versao e o `--generate-notes`.
- **Segredos com os nomes da esteira do PrismaAPI**: `DOCKER_USERNAME`, `DOCKER_PASSWORD`,
  `DOCKER_IMAGE` (`gurudohimalaia/prismaweb`).
- **Configuracoes mostra as duas versoes, API primeiro**, num painel sem descricao: "1.0.1 — Lançada em
  29 de Outubro de 2026", alinhada pela linha de base (`.detailRow`), data em `nowrap`. A web vem de
  `PRISMA_VERSION` e `PRISMA_RELEASE_DATE` (gravados pela esteira a partir de `VERSION` e `BUILD_DATE`);
  no `npm run dev`, o `vite.config.ts` le a maior tag `vX.Y.Z` do repositorio (a da ultima release, mesmo
  num branch antigo) e a data dela (`VITE_VERSAO` e
  `VITE_DATA_LANCAMENTO`, lidas so pelo `ambiente.ts`), para o desenvolvimento mostrar a versao atual
  (pedido do usuario); o build nao as grava, e "Versão de desenvolvimento" fica so para quando nao ha
  nem configuracao nem tag. A API vem de `GET /sistema/versao` (`sistemaService`), com "Tentar de novo"
  se falhar; o PrismaAPI de desenvolvimento tambem responde a ultima tag dele.

## Conexao com o PrismaAPI

`VITE_API_URL` aponta para `http://localhost:9017/PrismaAPI/v1` no perfil `dev`. O `clienteHttp` tem
timeout de 15 s, um ponto unico (`obterTokenAutenticacao`) para o token quando entrar o Spring Security
e normalizacao de erros em `ErroApi`: o corpo de erro e o `ErrorResponseDTO` (`types/dto/erro/ErrorResponseDTO.ts`), e
`interpretarErro` usa `detail` como mensagem e `type` como codigo. Cancelamento pelo `AbortSignal` sai como o proprio `AbortError`; so o estouro dos 15 s vira
`ErroApi` de `timeout`.

## Carregamento por tela

Cada pagina, menos o dashboard, e um pacote proprio, carregado ao abrir a tela (`carregarTela` em
`routes/`, sobre `React.lazy`), pedido do usuario para a primeira tela abrir mais rapido. O pacote inicial
leva React, roteador, provedores, layout, boas-vindas, a tela de falha e o dashboard; o Recharts
(`manualChunks.charts`) e pre-carregado em paralelo pelo `index.html`.

- **O dashboard fica no pacote inicial**, importado direto no `RotasAplicacao`: e a tela de entrada (`/`
  redireciona para ele). Sob demanda, ele virava uma fila (pacote inicial, depois o do dashboard, depois
  o Recharts) e abria 0,6 s mais devagar que antes da divisao num celular com 4G lento e CPU 4x mais
  lenta. Estatico, o `index.html` pre-carrega o Recharts em paralelo e ele abre 0,3 s mais rapido.
- **Qualquer outra tela do endereco ja e pedida quando o app inicia** (`precarregarTelas`, no
  carregamento do `RotasAplicacao`), em paralelo com `/telas/ocultas`; sem isso o pacote so era pedido
  depois de o layout receber a lista de telas ocultas. `telaPorCaminho` liga cada caminho a sua tela;
  caminho novo entra la.
- **As outras telas baixam depois, ociosas**: so depois que a tela atual chegou, do evento `load` e de
  mais `ESPERA_ANTES_DE_PRECARREGAR_MS` (2 s), num `requestIdleCallback` (com `setTimeout` onde ele nao
  existe). Antes da espera, o pre-carregamento disputava CPU e rede com a tela abrindo. Medido: navegar
  depois de 4 s na tela custa o mesmo que antes da divisao; nos primeiros 2 s, a primeira visita a uma
  tela ainda espera o pacote.
- **Dois `Suspense` com fallback vazio**: um no `LayoutAplicacao`, em volta do `Outlet`, para menu e
  header ficarem na tela, e outro no `RotasAplicacao`, para a 404. O React Router troca de tela numa
  transicao, o que segura a anterior ate o pacote novo chegar, sem piscar.
- **Pacote que sumiu recarrega a pagina uma vez**: depois de um deploy, uma aba antiga pede arquivos com
  hash que ja nao existem. `carregarTela` recarrega e marca `CHAVE_RECARGA_TELA` (`prisma:screen-reload`)
  no `sessionStorage`, para nao entrar em laco; a marca sai no proximo carregamento que der certo. Se
  falhar de novo, o erro sobe para o limite da tela (ver "Falha geral").
- Pagina nova entra no `RotasAplicacao` por `carregarTela(() => import('@/pages/<pacote>/X').then((m) => m.X))`.
  Importar uma pagina de forma estatica em outro arquivo a puxa de volta para o pacote inicial.

## Fora de escopo hoje

Autenticacao (por isso a sidebar nao mostra usuario), ESLint/Prettier, testes de componente e de tela e
exportacao de relatorio (PDF, CSV). Nao invente configuracao disso sem o
usuario pedir.
