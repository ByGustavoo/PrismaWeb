import type { AcompanhamentoMetaResponseDTO } from './AcompanhamentoMetaResponseDTO';

export interface ResumoMetasResponseDTO {
  itens: AcompanhamentoMetaResponseDTO[];
  quantidadeAcompanhando: number;
  quantidadeCompradas: number;
  totalAtual: number;
  totalInicial: number;
  variacaoTotal: number;
  economiaTotal: number;
}
