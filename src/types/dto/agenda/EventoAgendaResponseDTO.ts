import type { SituacaoEventoAgenda } from '@/types/enums/SituacaoEventoAgenda';
import type { TipoEventoAgenda } from '@/types/enums/TipoEventoAgenda';

export interface EventoAgendaResponseDTO {
  tipo: TipoEventoAgenda;
  descricao: string;
  valor: number;
  situacao: SituacaoEventoAgenda;
  recorrente: boolean;
  dataOriginal?: string;
  recorrentesPrevistas?: number;
  rota: string;
}
