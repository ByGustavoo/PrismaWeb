import type { InvestimentoResponseDTO } from './InvestimentoResponseDTO';

export interface PosicaoResponseDTO {
  investimento: InvestimentoResponseDTO;
  rendimento: number;
  rentabilidade: number;
  participacao: number;
}
