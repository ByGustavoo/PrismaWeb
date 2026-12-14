import type { DiaAgendaResponseDTO } from './DiaAgendaResponseDTO';
import type { MenorSaldoDoDiaResponseDTO } from './MenorSaldoDoDiaResponseDTO';

export interface AgendaResponseDTO {
  mes: string;
  hoje: string;
  saldoAtual: number;
  saldoInicial: number;
  entradas: number;
  saidas: number;
  aReceber: number;
  aPagar: number;
  saldoFinal: number;
  menorSaldo: MenorSaldoDoDiaResponseDTO;
  gastoVariavelMedio: number;
  temReceitaRecorrente: boolean;
  dias: DiaAgendaResponseDTO[];
}
