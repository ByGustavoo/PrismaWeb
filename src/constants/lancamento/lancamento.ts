import { rotuloFrequencia } from '@/constants/recorrente/recorrente';
import type { FormaLancamento, LancamentoResponseDTO, Opcao, SituacaoLancamento, Tendencia, TipoLancamento } from '@/types';

export const rotuloSituacaoLancamento: Record<SituacaoLancamento, string> = {
  PAGO: 'Concluído',
  PENDENTE: 'Pendente',
  AGENDADO: 'Agendado',
};

export const rotuloTipoLancamento: Record<TipoLancamento, string> = {
  RECEITA: 'Receita',
  DESPESA: 'Despesa',
  TRANSFERENCIA: 'Transferência',
};

const NOTA_PAGAMENTO_PARCELA = 'Gerada pelo pagamento da parcela';

export function notaLancamentoGerado(lancamento: LancamentoResponseDTO): string | undefined {
  if (lancamento.parcela) return NOTA_PAGAMENTO_PARCELA;
  if (lancamento.investimento?.tipo === 'APORTE') return 'Gerada pelo aporte no investimento';
  if (lancamento.investimento?.tipo === 'RESGATE') return 'Gerada pelo resgate do investimento';
  if (lancamento.recorrente) return `Recorrente — ${rotuloFrequencia[lancamento.recorrente.frequencia]}`;
  return undefined;
}

export function seloDoLancamento(lancamento: LancamentoResponseDTO): string | undefined {
  if (lancamento.parcela) return `Parcela ${lancamento.parcela.numero}/${lancamento.parcela.total}`;
  if (lancamento.recorrente) return 'Recorrente';
  return undefined;
}

export function ehLancamentoGerado(lancamento: LancamentoResponseDTO): boolean {
  return Boolean(lancamento.parcela ?? lancamento.investimento);
}

export function legendaVariacaoGasto(tendencia: Tendencia, substantivoPeriodo?: string): string | undefined {
  if (!substantivoPeriodo) {
    if (tendencia === 'ALTA') return 'Gastou mais';
    if (tendencia === 'BAIXA') return 'Gastou menos';
    return undefined;
  }
  if (tendencia === 'ALTA') return `a mais que no ${substantivoPeriodo} anterior`;
  if (tendencia === 'BAIXA') return `a menos que no ${substantivoPeriodo} anterior`;
  return `em relação ao ${substantivoPeriodo} anterior`;
}

export function legendaVariacaoReceita(tendencia: Tendencia): string | undefined {
  if (tendencia === 'ALTA') return 'Recebeu mais';
  if (tendencia === 'BAIXA') return 'Recebeu menos';
  return undefined;
}

export const rotuloPluralTipoLancamento: Record<TipoLancamento, string> = {
  RECEITA: 'Receitas',
  DESPESA: 'Despesas',
  TRANSFERENCIA: 'Transferências',
};

export const rotuloFormaLancamento: Record<FormaLancamento, string> = {
  CONTA: 'Débito em conta',
  'CARTAO_CREDITO': 'Cartão de crédito',
  PIX: 'Pix',
  DINHEIRO: 'Dinheiro',
};

export const formasLancamento: FormaLancamento[] = ['CONTA', 'PIX', 'CARTAO_CREDITO', 'DINHEIRO'];

const situacoesLancamento: SituacaoLancamento[] = ['PAGO', 'PENDENTE', 'AGENDADO'];

export const TAMANHO_PAGINA_LANCAMENTOS = 8;

export const TAMANHO_PAGINA_LANCAMENTOS_CARTOES = 4;

export const ALTURA_ESTIMADA_CABECALHO_TABELA_PX = 35;

export const BORDA_ESTIMADA_LINHA_TABELA_PX = 1;

export const ALTURA_ESTIMADA_CARTAO_LANCAMENTO_PX = 114;

export const ESPACO_ESTIMADO_CARTOES_LANCAMENTO_PX = 8;

export const DURACAO_SAIDA_VISUALIZACAO_MS = 120;

export const DURACAO_TROCA_VISUALIZACAO_MS = 720;

export const DURACAO_SAIDA_ORDENACAO_MS = 200;

export const FOLGA_ORDENACAO_PEQUENA_PX = 24;

export const opcoesSituacaoLancamento: Opcao[] = situacoesLancamento.map((situacao) => ({
  valor: situacao,
  rotulo: rotuloSituacaoLancamento[situacao],
}));
