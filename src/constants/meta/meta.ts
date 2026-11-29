import type { TomSelo } from '@/components/ui';
import type { LeituraMeta, Opcao, SituacaoMeta } from '@/types';
import { formatarPercentual } from '@/utils/formatacao';

export const rotuloSituacaoMeta: Record<SituacaoMeta, string> = {
  ACOMPANHANDO: 'Em acompanhamento',
  COMPRADA: 'Comprada',
  CANCELADA: 'Cancelada',
};

export const situacoesMeta: SituacaoMeta[] = ['ACOMPANHANDO', 'COMPRADA', 'CANCELADA'];

export const tomSituacaoMeta: Record<SituacaoMeta, TomSelo> = {
  ACOMPANHANDO: 'accent',
  COMPRADA: 'positive',
  CANCELADA: 'neutral',
};

export const opcoesSituacaoMeta: Opcao[] = situacoesMeta.map((status) => ({ valor: status, rotulo: rotuloSituacaoMeta[status],
}));

export const notificacaoSituacaoMeta: Record<SituacaoMeta, string> = {
  ACOMPANHANDO: 'Meta de volta ao acompanhamento!',
  COMPRADA: 'Meta marcada como comprada!',
  CANCELADA: 'Meta cancelada!',
};

export const textoLeituraMeta: Record<LeituraMeta, string> = {
  PRIMEIRO:
    'Só há um preço registrado. Consulte o produto de novo em alguns dias para ter com o que comparar.',
  MENOR: 'É o menor preço já registrado. Se a compra estava no plano, este é o melhor momento até agora.',
  ABAIXO_DA_MEDIA: 'O preço atual está abaixo da média registrada.',
  ACIMA_DA_MEDIA: 'O preço atual está acima da média registrada.',
  MAIOR: 'O preço atual está próximo do maior valor já registrado. Vale esperar mais uma consulta.',
  ESTAVEL: 'O preço não se moveu desde o primeiro registro.',
};

export const LEGENDA_VARIACAO_TOTAL_META = 'Desde o primeiro registro';

export function comparacaoComPrecoInicial(percentual: number): string {
  const rounded = Number(percentual.toFixed(1));
  if (rounded === 0) return 'Igual ao preço inicial';
  return `${formatarPercentual(Math.abs(rounded))} ${rounded > 0 ? 'mais caro' : 'mais barato'} que o preço inicial`;
}
