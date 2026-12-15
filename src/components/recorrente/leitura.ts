import { CalendarX2, Minus, PiggyBank, Sparkles, TrendingDown, TrendingUp, Waves } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TomSelo } from '@/components/ui';
import type { RecorrenteResponseDTO } from '@/types';
import { hojeISO } from '@/utils/data';
import { capitalizar, formatarMoeda, formatarNomeMes, formatarPercentual, formatarRotuloMes } from '@/utils/formatacao';

interface LeituraNoCartao {
  texto: string;
  tom: TomSelo;
  icone: LucideIcon;
}

interface FraseDoDetalhe {
  texto: string;
  tom: 'positive' | 'negative' | 'neutral';
}

function mesDaData(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function nomeDoMes(isoDate: string, hoje: string): string {
  const mes = mesDaData(isoDate);
  return mes.slice(0, 4) === hoje.slice(0, 4) ? formatarNomeMes(mes) : capitalizar(formatarRotuloMes(mes));
}

function mesPorExtenso(isoDate: string): string {
  return capitalizar(formatarRotuloMes(mesDaData(isoDate)));
}

const palavras = {
  DESPESA: {
    nenhum: 'Nenhuma cobrança lançada',
    caiu: 'quando a primeira cair',
    so: 'uma cobrança só',
    segundo: 'a partir da segunda',
    plural: 'cobranças',
    entre: 'de uma cobrança para outra',
  },
  RECEITA: {
    nenhum: 'Nenhum recebimento lançado',
    caiu: 'quando o primeiro cair',
    so: 'um recebimento só',
    segundo: 'a partir do segundo',
    plural: 'recebimentos',
    entre: 'de um recebimento para outro',
  },
} as const;

function porAnoDe(recorrente: RecorrenteResponseDTO, valor: number): number {
  if (recorrente.valor <= 0) return 0;
  return Math.round(((Math.abs(valor) * recorrente.custoAnual) / recorrente.valor) * 100) / 100;
}

function mudancaFicou(recorrente: RecorrenteResponseDTO): boolean {
  const ultima = recorrente.historico?.cobrancas.at(-1);
  return Boolean(ultima && recorrente.historico?.mudanca && ultima.data !== recorrente.historico.mudanca.data);
}

export function leituraDaAssinatura(recorrente: RecorrenteResponseDTO, hoje: string = hojeISO()): LeituraNoCartao {
  const historico = recorrente.historico;

  if (recorrente.situacao === 'PAUSADO') {
    return { texto: `Pausada — Economiza ${formatarMoeda(recorrente.custoAnual)} por ano`, tom: 'positive', icone: PiggyBank };
  }
  if (!historico) return { texto: 'Nenhuma cobrança em 12 meses', tom: 'neutral', icone: CalendarX2 };
  if (historico.quantidade === 1) return { texto: 'Primeira cobrança', tom: 'neutral', icone: Sparkles };

  const mudanca = historico.mudanca;
  if (mudanca) {
    const subiu = mudanca.diferenca > 0;
    const quando = `${subiu ? 'Subiu' : 'Baixou'} em ${nomeDoMes(mudanca.data, hoje)}`;
    return {
      texto: mudancaFicou(recorrente) ? `${quando} e não voltou` : quando,
      tom: subiu ? 'negative' : 'positive',
      icone: subiu ? TrendingUp : TrendingDown,
    };
  }

  if (historico.menorValor !== historico.maiorValor) return { texto: 'Uma cobrança fora do padrão', tom: 'neutral', icone: Waves };
  return { texto: `Mesmo valor em ${historico.quantidade} cobranças`, tom: 'neutral', icone: Minus };
}

export function fraseDaRecorrente(recorrente: RecorrenteResponseDTO): FraseDoDetalhe {
  const historico = recorrente.historico;

  if (recorrente.situacao === 'PAUSADO' && recorrente.tipo === 'DESPESA') {
    return { texto: `Pausada — Enquanto ela não volta, você deixa de gastar ${formatarMoeda(recorrente.custoAnual)} por ano.`, tom: 'positive' };
  }
  if (!historico) {
    return {
      texto: `${palavras[recorrente.tipo].nenhum} nos últimos 12 meses. O histórico aparece ${palavras[recorrente.tipo].caiu} em Lançamentos.`,
      tom: 'neutral',
    };
  }
  if (historico.quantidade === 1) {
    return { texto: `Por enquanto há ${palavras[recorrente.tipo].so}. A curva aparece ${palavras[recorrente.tipo].segundo}.`, tom: 'neutral' };
  }

  const mudanca = historico.mudanca;
  if (mudanca) {
    const subiu = mudanca.diferenca > 0;
    const percentual = mudanca.percentual === undefined ? '' : ` (${formatarPercentual(Math.abs(mudanca.percentual))})`;
    const ficou = mudancaFicou(recorrente) ? (subiu ? ' e não voltou ao valor antigo' : ' e continua assim') : '';
    const porAno = formatarMoeda(porAnoDe(recorrente, mudanca.diferenca));
    return {
      texto: `${subiu ? 'Subiu' : 'Baixou'} ${formatarMoeda(Math.abs(mudanca.diferenca))}${percentual} em ${mesPorExtenso(mudanca.data)}${ficou}. São ${porAno} ${subiu ? 'a mais' : 'a menos'} por ano.`,
      tom: subiu ? 'negative' : 'positive',
    };
  }

  if (historico.menorValor !== historico.maiorValor) {
    return {
      texto: `O valor muda ${palavras[recorrente.tipo].entre}: entre ${formatarMoeda(historico.menorValor)} e ${formatarMoeda(historico.maiorValor)} nos últimos 12 meses.`,
      tom: 'neutral',
    };
  }

  return { texto: `Mesmo valor nos ${historico.quantidade} ${palavras[recorrente.tipo].plural} dos últimos 12 meses.`, tom: 'neutral' };
}
