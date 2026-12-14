import type { TipoAviso } from '@/types/enums/TipoAviso';

export interface PreferenciasAvisosRequestDTO {
  tiposDesligados: TipoAviso[];
  diasAntecedencia: number;
  percentualLimiteCartao: number;
  diasLembreteInvestimento: number;
  diasLembreteMeta: number;
}
