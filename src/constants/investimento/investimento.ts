import { Bitcoin, Boxes, Building2, CandlestickChart, Coins, HandCoins, Landmark, LineChart, PiggyBank, Sprout, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ClasseAtivo, InvestimentoResponseDTO, TokenCor } from '@/types';
import { formatarInteiro } from '@/utils/formatacao';

export const rotuloClasseAtivo: Record<ClasseAtivo, string> = {
  'RENDA_FIXA': 'Renda fixa',
  CDB: 'CDB',
  RDB: 'RDB e caixinhas',
  TESOURO: 'Tesouro',
  POUPANCA: 'Poupança',
  PREVIDENCIA: 'Previdência privada',
  ACOES: 'Ações',
  ETF: 'ETFs',
  FUNDOS: 'Fundos',
  CRIPTO: 'Criptomoedas',
  OUTROS: 'Outros',
};

export const classesAtivo: ClasseAtivo[] = [
  'RENDA_FIXA',
  'CDB',
  'RDB',
  'TESOURO',
  'POUPANCA',
  'PREVIDENCIA',
  'ACOES',
  'ETF',
  'FUNDOS',
  'CRIPTO',
  'OUTROS',
];

export const corClasseAtivo: Record<ClasseAtivo, TokenCor> = {
  'RENDA_FIXA': 1,
  CDB: 2,
  RDB: 7,
  TESOURO: 5,
  POUPANCA: 12,
  PREVIDENCIA: 10,
  ACOES: 4,
  ETF: 11,
  FUNDOS: 3,
  CRIPTO: 8,
  OUTROS: 13,
};

export const dicaClasseAtivo: Partial<Record<ClasseAtivo, string>> = {
  RDB: 'Caixinhas e cofrinhos de bancos digitais costumam ser RDBs com resgate a qualquer momento — boas para reservas.',
  POUPANCA: 'Rende todo mês no aniversário da aplicação. Atualize o saldo quando conferir o extrato.',
  PREVIDENCIA: 'PGBL ou VGBL. Registre as contribuições como aportes e atualize o saldo quando consultar o extrato.',
};

export const iconeClasseAtivo: Record<ClasseAtivo, LucideIcon> = {
  'RENDA_FIXA': PiggyBank,
  CDB: Landmark,
  RDB: Wallet,
  TESOURO: Building2,
  POUPANCA: HandCoins,
  PREVIDENCIA: Sprout,
  ACOES: CandlestickChart,
  ETF: LineChart,
  FUNDOS: Boxes,
  CRIPTO: Bitcoin,
  OUTROS: Coins,
};

export const QUANTIDADE_INICIAL_MOVIMENTACOES = 8;

export type AcaoPorQuantidade = InvestimentoResponseDTO & { codigo: string; quantidade: number };

export function ehAcaoPorQuantidade(investimento: InvestimentoResponseDTO): investimento is AcaoPorQuantidade {
  return investimento.classeAtivo === 'ACOES' && investimento.quantidade !== undefined && investimento.codigo !== undefined;
}

export function ehAcaoSemQuantidade(investimento: InvestimentoResponseDTO): boolean {
  return investimento.classeAtivo === 'ACOES' && investimento.quantidade === undefined;
}

export function nomeDoInvestimento(investimento: InvestimentoResponseDTO): string {
  return investimento.codigo ? `${investimento.codigo} — ${investimento.nome}` : investimento.nome;
}

export function rotuloQuantidadeAcoes(quantidade: number): string {
  return `${formatarInteiro(quantidade)} ${quantidade === 1 ? 'ação' : 'ações'}`;
}
