import type { MenorSaldoDTO } from '@/types/dto/previsao/MenorSaldoDTO';
import type { FormaCompra } from '@/types/enums/FormaCompra';
import type { MesSimulacaoDTO } from './MesSimulacaoDTO';
import type { OpcaoCompraDTO } from './OpcaoCompraDTO';

export interface SimulacaoCompraDTO {
  saldoAtual: number;
  saldoMinimo: number;
  menorSaldoSemCompra: MenorSaldoDTO;
  recomendacao?: FormaCompra;
  aVista: OpcaoCompraDTO;
  parcelado?: OpcaoCompraDTO;
  meses: MesSimulacaoDTO[];
}
