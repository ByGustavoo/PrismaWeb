import type { CompraParceladaResponseDTO } from './CompraParceladaResponseDTO';
import type { ParcelaResponseDTO } from './ParcelaResponseDTO';

export interface PlanoCompraParceladaResponseDTO {
  compra: CompraParceladaResponseDTO;
  valorParcela: number;
  parcelasPagas: number;
  parcelasRestantes: number;
  valorPago: number;
  valorRestante: number;
  parcelaAtual: ParcelaResponseDTO | null;
  cronograma: ParcelaResponseDTO[];
}
