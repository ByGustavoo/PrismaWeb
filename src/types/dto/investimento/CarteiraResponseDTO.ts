import type { AlocacaoResponseDTO } from './AlocacaoResponseDTO';
import type { PontoEvolucaoResponseDTO } from './PontoEvolucaoResponseDTO';
import type { PosicaoResponseDTO } from './PosicaoResponseDTO';
import type { ReservaEmergenciaResponseDTO } from './ReservaEmergenciaResponseDTO';
import type { VariacaoResponseDTO } from '@/types/dto/dashboard/variacao/VariacaoResponseDTO';

export interface CarteiraResponseDTO {
  aportado: number;
  valorAtual: number;
  rendimento: number;
  rentabilidade: number;
  variacaoValorAtual: VariacaoResponseDTO;
  reserva: ReservaEmergenciaResponseDTO;
  alocacao: AlocacaoResponseDTO[];
  historico: PontoEvolucaoResponseDTO[];
  posicoes: PosicaoResponseDTO[];
}
