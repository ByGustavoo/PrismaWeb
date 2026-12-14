import type { Tendencia } from '@/types/enums/Tendencia';

export interface VariacaoResponseDTO {
  percentual?: number;
  diferenca: number;
  tendencia: Tendencia;
}
