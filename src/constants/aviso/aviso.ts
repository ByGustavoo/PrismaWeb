import type { Opcao, SeveridadeAviso, TipoAviso } from '@/types';

export const DIAS_HORIZONTE_AVISOS = 15;
export const AVISOS_MAXIMO_NO_CONTADOR = 99;
export const ESPERA_MAXIMA_SAIDA_PAINEL_AVISOS_MS = 400;
export const ENTRADAS_ESCALONADAS_PAINEL_AVISOS = 6;

interface GrupoSeveridadeAviso {
  severidade: SeveridadeAviso;
  titulo: string;
  resumo: (quantidade: number) => string;
}

export const gruposSeveridadeAviso: GrupoSeveridadeAviso[] = [
  {
    severidade: 'CRITICO',
    titulo: 'Urgentes',
    resumo: (quantidade) => (quantidade === 1 ? '1 urgente' : `${quantidade} urgentes`),
  },
  {
    severidade: 'ATENCAO',
    titulo: 'Pedem atenção',
    resumo: (quantidade) => `${quantidade} de atenção`,
  },
  {
    severidade: 'INFO',
    titulo: 'Para acompanhar',
    resumo: (quantidade) => `${quantidade} para acompanhar`,
  },
];

export type ControleTipoAviso = 'limiteCartao' | 'lembreteInvestimento' | 'lembreteMeta';

interface ItemTipoAviso {
  tipo: TipoAviso;
  rotulo: string;
  dica?: string;
  controle?: ControleTipoAviso;
}

interface GrupoTiposAviso {
  titulo: string;
  usaAntecedencia: boolean;
  itens: ItemTipoAviso[];
}

export const gruposTiposAviso: GrupoTiposAviso[] = [
  {
    titulo: 'Pagamentos e agenda',
    usaAntecedencia: true,
    itens: [
      { tipo: 'FATURA_VENCENDO', rotulo: 'Faturas do cartão' },
      { tipo: 'RECEITA_PREVISTA', rotulo: 'Receitas a receber' },
      { tipo: 'CONTA_VENCENDO', rotulo: 'Despesas pendentes' },
      { tipo: 'LANCAMENTO_AGENDADO', rotulo: 'Lançamentos agendados' },
      { tipo: 'RECORRENTE_VENCENDO', rotulo: 'Despesas recorrentes sem lançamento' },
    ],
  },
  {
    titulo: 'Planejamento',
    usaAntecedencia: false,
    itens: [
      { tipo: 'LIMITE_CARTAO', rotulo: 'Limite do cartão', controle: 'limiteCartao' },
      { tipo: 'ORCAMENTO_NO_LIMITE', rotulo: 'Orçamento perto do limite', dica: 'A partir de 80% do limite da categoria no mês' },
      { tipo: 'DIA_NEGATIVO_PREVISTO', rotulo: 'Dia sem dinheiro na agenda', dica: 'Quando o saldo de um dia deste mês ou do próximo fica abaixo de zero' },
      { tipo: 'SALDO_NEGATIVO_PREVISTO', rotulo: 'Saldo previsto negativo', dica: 'Quando a previsão dos próximos seis meses fica abaixo de zero' },
      { tipo: 'ASSINATURA_MAIS_CARA', rotulo: 'Assinatura mais cara', dica: 'Quando uma assinatura passa a cobrar mais que antes' },
    ],
  },
  {
    titulo: 'Lembretes',
    usaAntecedencia: false,
    itens: [
      { tipo: 'META_SEM_PRECO', rotulo: 'Metas sem preço novo', controle: 'lembreteMeta' },
      { tipo: 'INVESTIMENTO_DESATUALIZADO', rotulo: 'Investimentos sem atualização', controle: 'lembreteInvestimento' },
    ],
  },
];

export const opcoesAntecedenciaAviso: Opcao[] = [3, 7, 15, 30].map((dias) => ({
  valor: String(dias),
  rotulo: `${dias} dias antes`,
}));

export const opcoesLimiteCartaoAviso: Opcao[] = [70, 80, 90].map((percentual) => ({
  valor: String(percentual),
  rotulo: `A partir de ${percentual}%`,
}));

function opcoesDeLembrete(dias: number[]): Opcao[] {
  return dias.map((quantidade) => ({ valor: String(quantidade), rotulo: `Após ${quantidade} dias` }));
}

export const opcoesLembreteInvestimentoAviso = opcoesDeLembrete([15, 30, 60]);

export const opcoesLembreteMetaAviso = opcoesDeLembrete([7, 15, 30]);

export const opcoesAdiamentoAviso: Array<{ dias: number; rotulo: string }> = [
  { dias: 1, rotulo: 'Amanhã' },
  { dias: 3, rotulo: 'Em 3 dias' },
  { dias: 7, rotulo: 'Em 1 semana' },
];
