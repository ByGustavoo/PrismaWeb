import type { BaseCalculoPrevisaoResponseDTO } from './BaseCalculoPrevisaoResponseDTO';
import type { MenorSaldoResponseDTO } from './MenorSaldoResponseDTO';
import type { MesPrevisaoResponseDTO } from './MesPrevisaoResponseDTO';

export interface PrevisaoResponseDTO {
  saldoAtual: number;
  restanteMesAtual: MesPrevisaoResponseDTO;
  saldoInicial: number;
  meses: MesPrevisaoResponseDTO[];
  saldoFinal: number;
  resultadoMedio: number;
  menorSaldo: MenorSaldoResponseDTO;
  base: BaseCalculoPrevisaoResponseDTO;
}
