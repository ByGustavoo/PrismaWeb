import type { GastoCategoriaResponseDTO, RetrospectivaResponseDTO } from '@/types';

export const MINIMO_DE_MESES_RETROSPECTIVA = 3;
export const DURACAO_CENA_RETROSPECTIVA_MS = 7000;
const CATEGORIAS_EM_DESTAQUE_RETROSPECTIVA = 4;
const PRIMEIRO_DIA_DO_CONVITE_EM_DEZEMBRO = 15;
const ULTIMO_DIA_DO_CONVITE_EM_JANEIRO = 7;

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