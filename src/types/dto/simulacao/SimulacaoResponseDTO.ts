import type { MenorSaldoResponseDTO } from '@/types/dto/previsao/MenorSaldoResponseDTO';
import type { FormaCompra } from '@/types/enums/FormaCompra';
import type { MesSimulacaoResponseDTO } from './MesSimulacaoResponseDTO';
import type { OpcaoCompraResponseDTO } from './OpcaoCompraResponseDTO';

export interface SimulacaoResponseDTO {
  saldoAtual: number;
  saldoMinimo: number;
  menorSaldoSemCompra: MenorSaldoResponseDTO;
  recomendacao?: FormaCompra;
  aVista: OpcaoCompraResponseDTO;
  parcelado?: OpcaoCompraResponseDTO;
  meses: MesSimulacaoResponseDTO[];
}
