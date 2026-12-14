import type { MovimentacaoInvestimentoResponseDTO } from './MovimentacaoInvestimentoResponseDTO';
import type { PontoEvolucaoResponseDTO } from './PontoEvolucaoResponseDTO';
import type { PosicaoResponseDTO } from './PosicaoResponseDTO';

export interface ExtratoInvestimentoResponseDTO {
  posicao: PosicaoResponseDTO;
  quantidadeAportes: number;
  ultimoAporte: string | null;
  movimentacoes: MovimentacaoInvestimentoResponseDTO[];
  evolucao: PontoEvolucaoResponseDTO[];
}
