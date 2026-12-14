import type { RegraDoLimite } from '@/types/enums/RegraDoLimite';

export interface LivreParaGastarResponseDTO {
  valor: number;
  porDia?: number;
  diasRestantes: number;
  dataFinal: string;
  regra: RegraDoLimite;
  percentual?: number;
  limite?: number;
  gastoFeito: number;
  gastoPrevisto: number;
  saldoAtual: number;
  receitas: number;
  comprometido: number;
  faturas: number;
  recorrentes: number;
  agendados: number;
  aportes: number;
  proximasFaturas: number;
}
