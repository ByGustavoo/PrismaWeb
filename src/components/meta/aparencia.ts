import { ArrowDownRight, ArrowUpRight, CircleCheck, Minus, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TomValorMonetario } from '@/components/comum';
import type { TomSelo } from '@/components/ui';
import type { AcompanhamentoMetaResponseDTO, LeituraMeta, Tendencia } from '@/types';

export function tomPreco(trend: Tendencia): TomValorMonetario {
  if (trend === 'BAIXA') return 'positive';
  if (trend === 'ALTA') return 'negative';
  return 'muted';
}

export const iconeTendenciaPreco: Record<Tendencia, LucideIcon> = {
  BAIXA: ArrowDownRight,
  ALTA: ArrowUpRight,
  ESTAVEL: Minus,
};

export const rotuloTendenciaPreco: Record<Tendencia, string> = {
  BAIXA: 'Baixou',
  ALTA: 'Subiu',
  ESTAVEL: 'Estável',
};

export const tomSeloPreco: Record<Tendencia, TomSelo> = {
  BAIXA: 'positive',
  ALTA: 'negative',
  ESTAVEL: 'neutral',
};

export const classeTendenciaPreco: Record<Tendencia, string> = {
  BAIXA: 'down',
  ALTA: 'up',
  ESTAVEL: 'flat',
};

export const tomLeitura: Record<LeituraMeta, TomSelo> = {
  PRIMEIRO: 'neutral',
  MENOR: 'positive',
  ABAIXO_DA_MEDIA: 'neutral',
  ACIMA_DA_MEDIA: 'neutral',
  MAIOR: 'warning',
  ESTAVEL: 'neutral',
};

const rotuloLeituraNoCartao: Record<LeituraMeta, string> = {
  PRIMEIRO: 'Primeiro registro',
  MENOR: 'Menor preço já registrado',
  ABAIXO_DA_MEDIA: 'Abaixo da média',
  ACIMA_DA_MEDIA: 'Acima da média',
  MAIOR: 'Maior preço já registrado',
  ESTAVEL: 'Preço estável',
};

const iconeLeitura: Record<LeituraMeta, LucideIcon> = {
  PRIMEIRO: Sparkles,
  MENOR: TrendingDown,
  ABAIXO_DA_MEDIA: ArrowDownRight,
  ACIMA_DA_MEDIA: ArrowUpRight,
  MAIOR: TrendingUp,
  ESTAVEL: Minus,
};

export function leituraNoCartao({ meta, analise }: AcompanhamentoMetaResponseDTO): { texto: string; tom: TomSelo; icone: LucideIcon } {
  if (meta.situacao === 'COMPRADA') {
    return { texto: analise.leitura === 'MENOR' ? 'Comprada no menor preço' : 'Comprada', tom: 'positive', icone: CircleCheck };
  }

  return { texto: rotuloLeituraNoCartao[analise.leitura], tom: tomLeitura[analise.leitura], icone: iconeLeitura[analise.leitura] };
}
