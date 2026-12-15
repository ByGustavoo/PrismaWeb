import { corDaPaleta } from '@/constants/cores';
import type { GastoCategoriaResponseDTO, ID, RelatorioResponseDTO, TipoCategoria } from '@/types';

export type TipoNoMapa = 'categoria' | 'outras' | 'semCategoria' | 'investido' | 'resgatado' | 'sobrou' | 'saiuDoSaldo';

export interface ItemOutras {
  id: string;
  nome: string;
  valor: number;
}

export interface NoMapa {
  id: string;
  nome: string;
  valor: number;
  participacao: number;
  cor: string;
  tipo: TipoNoMapa;
  categoria?: { id: ID; tipo: TipoCategoria };
  itens?: ItemOutras[];
}

export interface MapaDoDinheiro {
  total: number;
  entradas: NoMapa[];
  saidas: NoMapa[];
}

export interface NoPosicionado extends NoMapa {
  y0: number;
  y1: number;
  faixa0: number;
  faixa1: number;
  centro0: number;
  centro1: number;
  rotulo: number;
}

export interface GeometriaDoMapa {
  altura: number;
  centro0: number;
  centro1: number;
  entradas: NoPosicionado[];
  saidas: NoPosicionado[];
}

export interface MedidasDoMapa {
  alturaAlvo: number;
  vaoEntradas: number;
  folgaSaidas: number;
  linhaMinimaSaidas: number;
  vaoAntesDoQueFicou: number;
  alturaMinimaNo: number;
  distanciaRotulosEntradas: number;
}

type NoSemParte = Omit<NoMapa, 'participacao'>;

const PARTE_MINIMA_SOZINHA = 0.05;
const CENTAVO = 0.005;
const COR_NEUTRA = 'var(--text-subtle)';
const COR_INVESTIDO = corDaPaleta(12);

const LIGADOS_AO_QUE_FICOU: TipoNoMapa[] = ['investido', 'sobrou'];

function centavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function somar(valores: number[]): number {
  return centavos(valores.reduce((soma, valor) => soma + valor, 0));
}

function somaDos(nos: NoSemParte[]): number {
  return somar(nos.map((no) => no.valor));
}

function noDaCategoria(gasto: GastoCategoriaResponseDTO): NoSemParte {
  return {
    id: `categoria-${gasto.categoria.id}`,
    nome: gasto.categoria.nome,
    valor: gasto.valor,
    cor: corDaPaleta(gasto.categoria.tokenCor),
    tipo: 'categoria',
    categoria: { id: gasto.categoria.id, tipo: gasto.categoria.tipo },
  };
}

function semCategoria(lado: 'entrada' | 'saida', total: number, porCategoria: GastoCategoriaResponseDTO[]): NoSemParte[] {
  const resto = centavos(total - somar(porCategoria.map((gasto) => gasto.valor)));
  if (resto <= CENTAVO) return [];
  return [{ id: `sem-categoria-${lado}`, nome: 'Sem categoria', valor: resto, cor: COR_NEUTRA, tipo: 'semCategoria' }];
}

function receitasDoMapa(dados: RelatorioResponseDTO): NoSemParte[] {
  return [
    ...dados.receitasPorCategoria.filter((gasto) => gasto.valor > CENTAVO).map(noDaCategoria),
    ...semCategoria('entrada', dados.receitas, dados.receitasPorCategoria),
  ];
}

function gastosDoPeriodo(dados: RelatorioResponseDTO): NoSemParte[] {
  return [
    ...dados.despesasPorCategoria.filter((gasto) => gasto.valor > CENTAVO).map(noDaCategoria),
    ...semCategoria('saida', dados.despesas, dados.despesasPorCategoria),
  ];
}

function doMenorParaOMaior(nos: NoSemParte[]): NoSemParte[] {
  return [...nos].sort((a, b) => a.valor - b.valor);
}

function agruparOsPequenos(gastos: NoSemParte[], total: number): NoSemParte[] {
  const pequenos = gastos.filter((gasto) => gasto.valor / total < PARTE_MINIMA_SOZINHA);
  if (pequenos.length < 2) return gastos;

  return [
    ...gastos.filter((gasto) => !pequenos.includes(gasto)),
    {
      id: 'outras-categorias',
      nome: 'Outras categorias',
      valor: somaDos(pequenos),
      cor: COR_NEUTRA,
      tipo: 'outras',
      itens: [...pequenos].sort((a, b) => b.valor - a.valor).map((gasto) => ({ id: gasto.id, nome: gasto.nome, valor: gasto.valor })),
    },
  ];
}

function movimentoDeInvestimento(investido: number): { entrada: NoSemParte[]; saida: NoSemParte[] } {
  if (investido > CENTAVO) return { entrada: [], saida: [{ id: 'investido', nome: 'Investido', valor: investido, cor: COR_INVESTIDO, tipo: 'investido' }] };
  if (investido < -CENTAVO) return { entrada: [{ id: 'resgatado', nome: 'Resgatado', valor: -investido, cor: COR_INVESTIDO, tipo: 'resgatado' }], saida: [] };
  return { entrada: [], saida: [] };
}

function comParticipacao(nos: NoSemParte[], total: number): NoMapa[] {
  return nos.map((no) => ({ ...no, participacao: total > 0 ? no.valor / total : 0 }));
}

function fechamento(entradas: NoSemParte[], saidas: NoSemParte[]): { entrada: NoSemParte[]; saida: NoSemParte[] } {
  const diferenca = centavos(somaDos(entradas) - somaDos(saidas));
  if (diferenca > CENTAVO) return { entrada: [], saida: [{ id: 'sobrou', nome: 'Sobrou', valor: diferenca, cor: 'var(--chart-2)', tipo: 'sobrou' }] };
  if (diferenca < -CENTAVO) return { entrada: [{ id: 'saiu-do-saldo', nome: 'Saiu do saldo', valor: -diferenca, cor: 'var(--chart-3)', tipo: 'saiuDoSaldo' }], saida: [] };
  return { entrada: [], saida: [] };
}

export function montarMapaDoDinheiro(dados: RelatorioResponseDTO): MapaDoDinheiro | null {
  const investimento = movimentoDeInvestimento(centavos(dados.investidoNoPeriodo ?? 0));
  const gastos = gastosDoPeriodo(dados);
  const receitas = [...receitasDoMapa(dados), ...investimento.entrada];
  const sobra = fechamento(receitas, [...gastos, ...investimento.saida]);
  const entradas = [...receitas, ...sobra.entrada];
  const total = somaDos(entradas);
  if (total <= CENTAVO) return null;

  const saidas = [...doMenorParaOMaior(agruparOsPequenos(gastos, total)), ...investimento.saida, ...sobra.saida];
  return { total, entradas: comParticipacao(entradas, total), saidas: comParticipacao(saidas, total) };
}

function vaosDasEntradas(nos: NoMapa[], vao: number): number[] {
  return nos.map((_, indice) => (indice === 0 ? 0 : vao));
}

function afastarRotulos(posicoes: number[], distancia: number, altura: number): number[] {
  const ajustadas = [...posicoes];
  for (let i = 1; i < ajustadas.length; i += 1) {
    const anterior = ajustadas[i - 1] ?? 0;
    const atual = ajustadas[i] ?? 0;
    if (atual - anterior < distancia) ajustadas[i] = anterior + distancia;
  }
  const ultimo = ajustadas[ajustadas.length - 1];
  if (ultimo !== undefined && ultimo > altura - distancia / 2) {
    ajustadas[ajustadas.length - 1] = altura - distancia / 2;
    for (let i = ajustadas.length - 2; i >= 0; i -= 1) {
      const seguinte = ajustadas[i + 1] ?? 0;
      const atual = ajustadas[i] ?? 0;
      if (seguinte - atual < distancia) ajustadas[i] = seguinte - distancia;
    }
  }
  return ajustadas;
}

function posicionarEntradas(nos: NoMapa[], escala: number, altura: number, centro0: number, medidas: MedidasDoMapa): NoPosicionado[] {
  const vaos = vaosDasEntradas(nos, medidas.vaoEntradas);
  const alturas = nos.map((no) => Math.max(medidas.alturaMinimaNo, no.valor * escala));
  const ocupado = alturas.reduce((soma, alto) => soma + alto, 0) + vaos.reduce((soma, vao) => soma + vao, 0);
  let topo = Math.max(0, (altura - ocupado) / 2);
  let noCentro = centro0;

  const posicionados = nos.map((no, indice) => {
    topo += vaos[indice] ?? 0;
    const alto = alturas[indice] ?? 0;
    const faixa = no.valor * escala;
    const posicionado = {
      ...no,
      y0: topo,
      y1: topo + alto,
      faixa0: topo + (alto - faixa) / 2,
      faixa1: topo + (alto + faixa) / 2,
      centro0: noCentro,
      centro1: noCentro + faixa,
      rotulo: topo + alto / 2,
    };
    topo += alto;
    noCentro += faixa;
    return posicionado;
  });

  const rotulos = afastarRotulos(posicionados.map((no) => no.rotulo), medidas.distanciaRotulosEntradas, altura);
  return posicionados.map((no, indice) => ({ ...no, rotulo: rotulos[indice] ?? no.rotulo }));
}

function linhasDasSaidas(nos: NoMapa[], escala: number, medidas: MedidasDoMapa): { linhas: NoPosicionado[]; altura: number } {
  const primeiroQueFicou = nos.findIndex((no) => LIGADOS_AO_QUE_FICOU.includes(no.tipo));
  let topo = 0;

  const linhas = nos.map((no, indice) => {
    if (indice > 0 && indice === primeiroQueFicou) topo += medidas.vaoAntesDoQueFicou;
    const alturaDoNo = Math.max(medidas.alturaMinimaNo, no.valor * escala);
    const alturaDaLinha = Math.max(medidas.linhaMinimaSaidas, alturaDoNo + medidas.folgaSaidas);
    const meio = topo + alturaDaLinha / 2;
    const faixa = no.valor * escala;
    const linha = { ...no, y0: meio - alturaDoNo / 2, y1: meio + alturaDoNo / 2, faixa0: meio - faixa / 2, faixa1: meio + faixa / 2, centro0: 0, centro1: 0, rotulo: meio };
    topo += alturaDaLinha;
    return linha;
  });

  return { linhas, altura: topo };
}

function escalaDoMapa(mapa: MapaDoDinheiro, medidas: MedidasDoMapa): number {
  const temQueFicou = mapa.saidas.some((no, indice) => indice > 0 && LIGADOS_AO_QUE_FICOU.includes(no.tipo));
  const livreNasSaidas =
    medidas.alturaAlvo - mapa.saidas.length * (medidas.folgaSaidas + medidas.alturaMinimaNo) - (temQueFicou ? medidas.vaoAntesDoQueFicou : 0);
  const livreNasEntradas =
    medidas.alturaAlvo - Math.max(0, mapa.entradas.length - 1) * medidas.vaoEntradas - mapa.entradas.length * medidas.alturaMinimaNo;
  return Math.max(0, Math.min(livreNasSaidas, livreNasEntradas)) / mapa.total;
}

function ligarAoCentro(linhas: NoPosicionado[], deslocamento: number, centro0: number): NoPosicionado[] {
  let noCentro = centro0;
  return linhas.map((linha) => {
    const faixa = linha.faixa1 - linha.faixa0;
    const ligada = {
      ...linha,
      y0: linha.y0 + deslocamento,
      y1: linha.y1 + deslocamento,
      faixa0: linha.faixa0 + deslocamento,
      faixa1: linha.faixa1 + deslocamento,
      rotulo: linha.rotulo + deslocamento,
      centro0: noCentro,
      centro1: noCentro + faixa,
    };
    noCentro += faixa;
    return ligada;
  });
}

export function geometriaDoMapa(mapa: MapaDoDinheiro, medidas: MedidasDoMapa): GeometriaDoMapa {
  const escala = escalaDoMapa(mapa, medidas);
  const saidas = linhasDasSaidas(mapa.saidas, escala, medidas);
  const alturaDoCentro = mapa.total * escala;
  const alturaDasEntradas =
    alturaDoCentro + Math.max(0, mapa.entradas.length - 1) * medidas.vaoEntradas + mapa.entradas.length * medidas.alturaMinimaNo;
  const altura = Math.max(saidas.altura, alturaDasEntradas, alturaDoCentro);
  const centro0 = (altura - alturaDoCentro) / 2;

  return {
    altura,
    centro0,
    centro1: centro0 + alturaDoCentro,
    entradas: posicionarEntradas(mapa.entradas, escala, altura, centro0, medidas),
    saidas: ligarAoCentro(saidas.linhas, (altura - saidas.altura) / 2, centro0),
  };
}

export function caminhoDaFaixa(x0: number, topo0: number, base0: number, x1: number, topo1: number, base1: number): string {
  const meio = (x0 + x1) / 2;
  return `M${x0},${topo0} C${meio},${topo0} ${meio},${topo1} ${x1},${topo1} L${x1},${base1} C${meio},${base1} ${meio},${base0} ${x0},${base0} Z`;
}
