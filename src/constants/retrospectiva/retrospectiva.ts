import type {
  ConclusoesRetrospectivaResponseDTO,
  GastoCategoriaResponseDTO,
  GastoDoDiaResponseDTO,
  MesRetrospectivaResponseDTO,
  RetrospectivaResponseDTO,
} from '@/types';

export const MINIMO_DE_MESES_RETROSPECTIVA = 3;
export const DURACAO_CENA_RETROSPECTIVA_MS = 7000;
const CATEGORIAS_EM_DESTAQUE_RETROSPECTIVA = 4;
const PRIMEIRO_DIA_DO_CONVITE_EM_DEZEMBRO = 15;
const ULTIMO_DIA_DO_CONVITE_EM_JANEIRO = 7;
const MESES_NO_PODIO = 3;
const MAXIMO_DE_MARCOS = 3;
const MESES_ENTRE_MARCOS = 2;
const DESPESAS_EM_DESTAQUE_NO_DIA = 4;
const PASSOS_DOS_MARCOS = [1, 2, 5];
const MS_POR_DIA = 86_400_000;

export type IdCenaRetrospectiva =
  | 'abertura'
  | 'numeros'
  | 'melhorMes'
  | 'paraOndeFoi'
  | 'diaMaisCaro'
  | 'concluido'
  | 'patrimonio'
  | 'fechamento';

export const nomeCenaRetrospectiva: Record<IdCenaRetrospectiva, string> = {
  abertura: 'Abertura',
  numeros: 'O ano em três números',
  melhorMes: 'O melhor mês',
  paraOndeFoi: 'Para onde foi',
  diaMaisCaro: 'O dia mais caro',
  concluido: 'O que você concluiu',
  patrimonio: 'Patrimônio',
  fechamento: 'Fechamento',
};

export function anoDaRetrospectiva(hoje: Date = new Date()): number {
  return hoje.getMonth() === 11 ? hoje.getFullYear() : hoje.getFullYear() - 1;
}

export function conviteNoPeriodo(hoje: Date = new Date()): boolean {
  const dia = hoje.getDate();
  return (hoje.getMonth() === 11 && dia >= PRIMEIRO_DIA_DO_CONVITE_EM_DEZEMBRO) || (hoje.getMonth() === 0 && dia <= ULTIMO_DIA_DO_CONVITE_EM_JANEIRO);
}

function temRetrospectiva(retrospectiva: RetrospectivaResponseDTO): boolean {
  return retrospectiva.mesesComLancamentos >= MINIMO_DE_MESES_RETROSPECTIVA && retrospectiva.numeros !== undefined;
}

export function cenasDaRetrospectiva(retrospectiva: RetrospectivaResponseDTO): IdCenaRetrospectiva[] {
  if (!temRetrospectiva(retrospectiva)) return [];

  const presentes: Record<IdCenaRetrospectiva, boolean> = {
    abertura: true,
    numeros: retrospectiva.numeros !== undefined,
    melhorMes: retrospectiva.melhorMes !== undefined,
    paraOndeFoi: (retrospectiva.paraOndeFoi?.length ?? 0) > 0,
    diaMaisCaro: retrospectiva.diaMaisCaro !== undefined,
    concluido: concluiuAlgo(retrospectiva),
    patrimonio: retrospectiva.patrimonio !== undefined,
    fechamento: true,
  };

  return (Object.keys(nomeCenaRetrospectiva) as IdCenaRetrospectiva[]).filter((cena) => presentes[cena]);
}

function concluiuAlgo(retrospectiva: RetrospectivaResponseDTO): boolean {
  const concluido = retrospectiva.concluido;
  if (!concluido) return false;
  return concluido.comprasQuitadas.length > 0 || concluido.metasCompradas.length > 0;
}

interface CategoriasEmDestaque {
  principais: GastoCategoriaResponseDTO[];
  outras: { quantidade: number; valor: number; participacao: number } | null;
}

export function categoriasEmDestaque(
  categorias: GastoCategoriaResponseDTO[],
  quantas: number = CATEGORIAS_EM_DESTAQUE_RETROSPECTIVA,
): CategoriasEmDestaque {
  const principais = categorias.slice(0, quantas);
  const resto = categorias.slice(quantas);

  if (resto.length === 0) return { principais, outras: null };

  return {
    principais,
    outras: {
      quantidade: resto.length,
      valor: somarCentavos(resto.map((categoria) => categoria.valor)),
      participacao: resto.reduce((soma, categoria) => soma + categoria.participacao, 0),
    },
  };
}

function somarCentavos(valores: number[]): number {
  return valores.reduce((soma, valor) => soma + Math.round(valor * 100), 0) / 100;
}

export function fracaoDoMes(data: string): number {
  const [ano, mes, dia] = data.split('-').map(Number);
  const diasNoMes = new Date(ano ?? 1970, mes ?? 1, 0).getDate();
  return ((dia ?? 1) - 0.5) / diasNoMes;
}

export function indiceDoMes(meses: { mes: string }[], data: string): number {
  return meses.findIndex((mes) => data.startsWith(mes.mes));
}
export function diasContados(dataInicial: string, dataFinal: string): number {
  const inicio = Date.UTC(...partesDaData(dataInicial));
  const fim = Date.UTC(...partesDaData(dataFinal));
  return Math.max(0, Math.round((fim - inicio) / MS_POR_DIA) + 1);
}

function partesDaData(data: string): [number, number, number] {
  const [ano, mes, dia] = data.split('-').map(Number);
  return [ano ?? 1970, (mes ?? 1) - 1, dia ?? 1];
}

export function porMes(valor: number, quantidadeDeMeses: number): number {
  return quantidadeDeMeses > 0 ? valor / quantidadeDeMeses : 0;
}

function teveMovimento(mes: MesRetrospectivaResponseDTO): boolean {
  return mes.entrou !== 0 || mes.saiu !== 0;
}

export function mesesComMovimento(meses: MesRetrospectivaResponseDTO[]): MesRetrospectivaResponseDTO[] {
  return meses.filter(teveMovimento);
}

export function diasDosMesesComMovimento(meses: MesRetrospectivaResponseDTO[], dataInicial: string, dataFinal: string): number {
  return mesesComMovimento(meses).reduce((soma, mes) => {
    const [ano, numero] = partesDaData(`${mes.mes}-01`);
    const ultimoDia = new Date(ano, numero + 1, 0).getDate();
    const inicio = maiorData(`${mes.mes}-01`, dataInicial);
    const fim = menorData(`${mes.mes}-${String(ultimoDia).padStart(2, '0')}`, dataFinal);
    return inicio > fim ? soma : soma + diasContados(inicio, fim);
  }, 0);
}

function maiorData(a: string, b: string): string {
  return a > b ? a : b;
}

function menorData(a: string, b: string): string {
  return a < b ? a : b;
}

export function podioDosMeses(meses: MesRetrospectivaResponseDTO[]): MesRetrospectivaResponseDTO[] {
  return meses
    .filter((mes) => mes.fechado && teveMovimento(mes))
    .sort((a, b) => b.sobrou - a.sobrou)
    .slice(0, MESES_NO_PODIO);
}

export function diasComunsNoDia(valorDoDia: number, saiuNoAno: number, dias: number): number {
  if (saiuNoAno <= 0 || dias <= 0) return 1;
  return Math.max(1, Math.round(valorDoDia / (saiuNoAno / dias)));
}

export function conquistasDoAno(concluido: ConclusoesRetrospectivaResponseDTO | undefined): { total: number; economia: number } {
  const compras = concluido?.comprasQuitadas ?? [];
  const metas = concluido?.metasCompradas ?? [];
  const total = somarCentavos([...compras.map((compra) => compra.valorTotal), ...metas.map((meta) => meta.precoFinal)]);
  const economia = somarCentavos(metas.map((meta) => Math.max(0, meta.precoInicial - meta.precoFinal)));
  return { total, economia };
}

interface MesesNoAzul {
  azul: number;
  fechados: number;
  semMovimento: number;
}

export function mesesNoAzul(meses: MesRetrospectivaResponseDTO[]): MesesNoAzul {
  const fechados = meses.filter((mes) => mes.fechado);
  const comMovimento = fechados.filter(teveMovimento);
  return {
    azul: comMovimento.filter((mes) => mes.sobrou >= 0).length,
    fechados: comMovimento.length,
    semMovimento: fechados.length - comMovimento.length,
  };
}

interface DespesasDoDia {
  principais: GastoDoDiaResponseDTO[];
  outras: { quantidade: number; valor: number } | null;
}

export function despesasEmDestaqueNoDia(
  gastos: GastoDoDiaResponseDTO[],
  quantas: number = DESPESAS_EM_DESTAQUE_NO_DIA,
): DespesasDoDia {
  const ordenados = [...gastos].sort((a, b) => b.valor - a.valor);
  if (ordenados.length <= quantas + 1) return { principais: ordenados, outras: null };

  const resto = ordenados.slice(quantas);
  return {
    principais: ordenados.slice(0, quantas),
    outras: { quantidade: resto.length, valor: somarCentavos(resto.map((gasto) => gasto.valor)) },
  };
}

interface MarcoDoPatrimonio {
  indice: number;
  valor: number;
}

export function marcosDoPatrimonio(meses: MesRetrospectivaResponseDTO[], inicio: number): MarcoDoPatrimonio[] {
  const maximo = Math.max(inicio, ...meses.map((mes) => mes.patrimonio));
  if (maximo <= 0) return [];

  for (const passo of passosDosMarcos(maximo)) {
    const limites = limitesCruzados(inicio, maximo, passo);
    if (limites.length === 0 || limites.length > MAXIMO_DE_MARCOS) continue;
    const marcos = limites.flatMap((valor) => {
      const indice = meses.findIndex((mes) => mes.patrimonio >= valor);
      return indice >= 0 ? [{ indice, valor }] : [];
    });
    return espacarMarcos(marcos);
  }

  return [];
}

function espacarMarcos(marcos: MarcoDoPatrimonio[]): MarcoDoPatrimonio[] {
  const ordenados = [...marcos].sort((a, b) => a.indice - b.indice || a.valor - b.valor);

  return ordenados.reduce<MarcoDoPatrimonio[]>((espacados, marco) => {
    const anterior = espacados[espacados.length - 1];
    if (anterior && marco.indice - anterior.indice < MESES_ENTRE_MARCOS) return [...espacados.slice(0, -1), marco];
    return [...espacados, marco];
  }, []);
}

function passosDosMarcos(maximo: number): number[] {
  const ordem = 10 ** Math.floor(Math.log10(maximo));
  return [ordem / 100, ordem / 10, ordem].flatMap((base) => PASSOS_DOS_MARCOS.map((multiplo) => base * multiplo)).filter((passo) => passo >= 1);
}

function limitesCruzados(inicio: number, maximo: number, passo: number): number[] {
  const limites: number[] = [];
  for (let valor = Math.floor(inicio / passo) * passo + passo; valor <= maximo; valor += passo) limites.push(valor);
  return limites;
}

export function rotuloDoMarco(valor: number): string {
  if (valor >= 1_000_000) {
    const milhoes = valor / 1_000_000;
    return `${formatarComVirgula(milhoes)} ${milhoes < 2 ? 'milhão' : 'milhões'}`;
  }
  if (valor >= 1000) return `${formatarComVirgula(valor / 1000)} mil`;
  return formatarComVirgula(valor);
}

function formatarComVirgula(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace('.', ',');
}
