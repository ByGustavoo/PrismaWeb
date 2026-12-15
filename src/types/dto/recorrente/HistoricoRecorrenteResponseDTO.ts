import type { Tendencia } from '@/types/enums/Tendencia';
import type { CobrancaRecorrenteResponseDTO } from './CobrancaRecorrenteResponseDTO';
import type { MudancaPrecoRecorrenteResponseDTO } from './MudancaPrecoRecorrenteResponseDTO';

export interface HistoricoRecorrenteResponseDTO {
  cobrancas: CobrancaRecorrenteResponseDTO[];
  quantidade: number;
  totalPago: number;
  primeiroValor: number;
  ultimoValor: number;
  menorValor: number;
  maiorValor: number;
  valorMedio: number;
  variacao: number;
  variacaoPercentual?: number;
  tendencia: Tendencia;
  mudanca?: MudancaPrecoRecorrenteResponseDTO;
}
