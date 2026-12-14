import type { TipoAviso } from '@/types/enums/TipoAviso';

export interface PreferenciasAvisosResponseDTO {
  tiposDesligados: TipoAviso[];
  diasAntecedencia: number;
  percentualLimiteCartao: number;
  diasLembreteInvestimento: number;
  diasLembreteMeta: number;
}
