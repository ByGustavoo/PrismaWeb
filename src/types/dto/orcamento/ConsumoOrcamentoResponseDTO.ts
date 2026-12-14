import type { OrcamentoResponseDTO } from './OrcamentoResponseDTO';
import type { SituacaoOrcamento } from '@/types/enums/SituacaoOrcamento';

export interface ConsumoOrcamentoResponseDTO {
  orcamento: OrcamentoResponseDTO;
  gasto: number;
  restante: number;
  consumo: number;
  projecao: number;
  situacao: SituacaoOrcamento;
}
