import { caminhos } from '@/routes/caminhos';
import type { LivreParaGastarResponseDTO } from '@/types';
import { deslocarChaveMes } from '@/utils/data';
import { formatarDiaEMes, formatarNomeMes } from '@/utils/formatacao';

export type ChaveTrecho = 'faturas' | 'recorrentes' | 'agendados' | 'aportes';

export interface TrechoComprometido {
  chave: ChaveTrecho;
  rotulo: string;
  valor: number;
  destino: string;
}

const trechos: Omit<TrechoComprometido, 'valor'>[] = [
  { chave: 'faturas', rotulo: 'Faturas', destino: caminhos.faturas },
  { chave: 'recorrentes', rotulo: 'Recorrentes', destino: caminhos.recorrentes },
  { chave: 'agendados', rotulo: 'Agendados', destino: caminhos.lancamentos },
  { chave: 'aportes', rotulo: 'Aportes', destino: caminhos.transferencias },
];

export function trechosComprometidos(livre: LivreParaGastarResponseDTO): TrechoComprometido[] {
  return trechos.map((trecho) => ({ ...trecho, valor: livre[trecho.chave] })).filter((trecho) => trecho.valor > 0);
}

export function tituloDoLivre(livre: LivreParaGastarResponseDTO): string {
  if (livre.valor < 0) return `Falta para fechar ${formatarNomeMes(livre.dataFinal.slice(0, 7))}`;
  return `Livre para gastar até ${formatarDiaEMes(livre.dataFinal)}`;
}

export function resumoDaConta(livre: LivreParaGastarResponseDTO): string {
  if (livre.valor < 0) return `Quanto falta para fechar ${formatarNomeMes(livre.dataFinal.slice(0, 7))}`;
  return `Quanto ainda dá para gastar até ${formatarDiaEMes(livre.dataFinal)}`;
}

export function notaDosDias(livre: LivreParaGastarResponseDTO): string {
  if (livre.valor < 0) return 'O que já está comprometido passa do que você tem';
  if (livre.porDia === undefined) return 'Tudo o que você tem já está comprometido';
  if (livre.diasRestantes === 1) return 'para hoje, o último dia do mês';
  return `por dia — ${livre.diasRestantes} dias, contando hoje`;
}

export function mesDasProximasFaturas(livre: LivreParaGastarResponseDTO): string {
  return formatarNomeMes(deslocarChaveMes(livre.dataFinal.slice(0, 7), 1));
}
