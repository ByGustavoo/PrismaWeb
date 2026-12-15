export const caminhos = {
  dashboard: '/dashboard',

  lancamentos: '/lancamentos',
  receitas: '/lancamentos/receitas',
  despesas: '/lancamentos/despesas',
  transferencias: '/lancamentos/transferencias',

  contas: '/contas',
  cartoes: '/cartoes',
  faturas: '/faturas',
  parcelamentos: '/parcelamentos',

  investimentos: '/investimentos',

  orcamento: '/planejamento/orcamento',
  recorrentes: '/planejamento/recorrentes',
  previsao: '/planejamento/previsao',
  simulacaoCompra: '/planejamento/posso-comprar',
  metas: '/planejamento/metas',
  agenda: '/planejamento/agenda',

  relatorios: '/relatorios',
  configuracoes: '/configuracoes',

  retrospectiva: '/retrospectiva',
} as const;

export const PARAMETRO_NOVO_LANCAMENTO = 'novo';

export const valoresNovoLancamento = {
  receita: 'RECEITA',
  despesa: 'DESPESA',
  transferencia: 'TRANSFERENCIA',
} as const;

export const PARAMETRO_BUSCA = 'busca';
export const PARAMETRO_CATEGORIA = 'categoria';
export const PARAMETRO_CONTA = 'conta';
export const PARAMETRO_EDITAR_LANCAMENTO = 'editar';
export const PARAMETRO_DATA_INICIAL = 'dataInicial';
export const PARAMETRO_DATA_FINAL = 'dataFinal';

export const PARAMETRO_CARTAO = 'cartao';
export const PARAMETRO_COMPRA = 'compra';
export const PARAMETRO_FATURA = 'fatura';

export const PARAMETRO_INVESTIMENTO = 'investimento';

export const PARAMETRO_META = 'meta';

export const PARAMETRO_RECORRENTE = 'recorrente';

export const PARAMETRO_DIA = 'dia';
